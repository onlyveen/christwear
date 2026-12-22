import { and, asc, desc, eq, gt, ilike, inArray, lt, or, sql, count } from "drizzle-orm";
import { site } from "@/config/site";
import { orderItems, orders, type Order, type OrderItem, type OrderStatus } from "./db/schema";
import type { Db } from "./db/types";
import { newOrderNumber, newPublicId } from "./ids";
import { commitReservations, releaseReservations, reserveStock } from "./inventory";
import { priceCart } from "./pricing";
import { getProductsByIds } from "./products-db";
import type { PaymentGateway } from "./razorpay";
import type { CheckoutInput } from "./validation";

export class RateLimitError extends Error {}
export class AmountMismatchError extends Error {}
export class TransitionError extends Error {}

export type OrderWithItems = Order & { items: OrderItem[] };

const PAID_STATES: OrderStatus[] = ["paid", "packed", "shipped", "delivered", "refunded"];
const MAX_PENDING_PER_IP = 5;
const PENDING_WINDOW_MS = 10 * 60_000;

function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

/**
 * Create a pending order, hold its stock, and open a Razorpay order for the
 * server-computed total. The client never supplies prices or amounts.
 */
export async function createCheckout(
  db: Db,
  gateway: PaymentGateway,
  input: CheckoutInput,
  opts: { now?: Date; ipHash?: string } = {},
) {
  const now = opts.now ?? new Date();
  const catalog = await getProductsByIds(db, input.lines.map((l) => l.productId));
  const totals = priceCart(input.lines, input.deliveryMethod, catalog);

  if (opts.ipHash) {
    const [{ n }] = await db
      .select({ n: count() })
      .from(orders)
      .where(
        and(
          eq(orders.ipHash, opts.ipHash),
          eq(orders.status, "pending_payment"),
          gt(orders.createdAt, new Date(now.getTime() - PENDING_WINDOW_MS)),
        ),
      );
    if (Number(n) >= MAX_PENDING_PER_IP) {
      throw new RateLimitError("Too many unfinished checkouts. Please wait a few minutes and try again.");
    }
  }

  const holdExpiresAt = new Date(now.getTime() + site.holdMinutes * 60_000);

  let created: Order | undefined;
  for (let attempt = 0; attempt < 3 && !created; attempt++) {
    try {
      created = await db.transaction(async (tx) => {
        const [order] = await tx
          .insert(orders)
          .values({
            publicId: newPublicId(),
            number: newOrderNumber(now),
            status: "pending_payment",
            customerName: input.name,
            phone: input.phone,
            email: input.email,
            address: input.deliveryMethod === "ship" ? (input.address ?? null) : null,
            deliveryMethod: input.deliveryMethod,
            note: input.note || null,
            subtotalPaise: totals.subtotalPaise,
            shippingPaise: totals.shippingPaise,
            totalPaise: totals.totalPaise,
            ipHash: opts.ipHash ?? null,
            holdExpiresAt,
            createdAt: now,
            updatedAt: now,
          })
          .returning();
        await tx.insert(orderItems).values(
          totals.lines.map((l) => ({
            orderId: order!.id,
            sku: l.sku,
            productId: l.productId,
            productCode: l.productCode,
            productName: l.productName,
            size: l.size,
            qty: l.qty,
            unitPaise: l.unitPaise,
          })),
        );
        await reserveStock(tx, order!.id, totals.lines, holdExpiresAt, now);
        return order!;
      });
    } catch (err) {
      // Order number collision: retry with a new one. Anything else bubbles up.
      if (!isUniqueViolation(err) || attempt === 2) throw err;
    }
  }
  const order = created!;

  let gatewayOrderId: string;
  try {
    const g = await gateway.createOrder({
      amountPaise: order.totalPaise,
      receipt: order.number,
      notes: { public_id: order.publicId },
    });
    gatewayOrderId = g.id;
  } catch (err) {
    await db.transaction(async (tx) => {
      await releaseReservations(tx, order.id, now);
      await tx
        .update(orders)
        .set({ status: "cancelled", cancelledAt: now, updatedAt: now })
        .where(eq(orders.id, order.id));
    });
    throw err;
  }

  await db
    .update(orders)
    .set({ razorpayOrderId: gatewayOrderId, updatedAt: now })
    .where(eq(orders.id, order.id));

  return {
    publicId: order.publicId,
    number: order.number,
    razorpayOrderId: gatewayOrderId,
    amountPaise: order.totalPaise,
    currency: "INR" as const,
    holdExpiresAt,
  };
}

/**
 * Mark an order paid exactly once. Safe to call from both the browser
 * callback and the webhook, in any order and any number of times: the row
 * lock serialises them and only the first call transitions the order.
 */
export async function markOrderPaid(
  db: Db,
  args: { razorpayOrderId: string; razorpayPaymentId: string; amountPaise?: number },
  now: Date = new Date(),
): Promise<{ order: Order; transitioned: boolean } | null> {
  return db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.razorpayOrderId, args.razorpayOrderId))
      .for("update");
    if (!order) return null;

    if (args.amountPaise !== undefined && args.amountPaise !== order.totalPaise) {
      throw new AmountMismatchError(`Paid amount does not match order ${order.number}`);
    }
    if (PAID_STATES.includes(order.status)) return { order, transitioned: false };

    const stockIssue = await commitReservations(tx, order.id, now);
    const [updated] = await tx
      .update(orders)
      .set({
        status: "paid",
        paidAt: now,
        razorpayPaymentId: args.razorpayPaymentId,
        stockIssue,
        cancelledAt: null,
        updatedAt: now,
      })
      .where(eq(orders.id, order.id))
      .returning();
    return { order: updated!, transitioned: true };
  });
}

/** Cancel checkouts abandoned well past their hold and release their stock. */
export async function cancelStaleOrders(db: Db, now: Date = new Date(), graceMinutes = 60): Promise<number> {
  const cutoff = new Date(now.getTime() - graceMinutes * 60_000);
  const stale = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.status, "pending_payment"), lt(orders.holdExpiresAt, cutoff)))
    .limit(500);
  for (const { id } of stale) {
    await db.transaction(async (tx) => {
      const [row] = await tx.select({ status: orders.status }).from(orders).where(eq(orders.id, id)).for("update");
      if (row?.status !== "pending_payment") return;
      await releaseReservations(tx, id, now);
      await tx.update(orders).set({ status: "cancelled", cancelledAt: now, updatedAt: now }).where(eq(orders.id, id));
    });
  }
  return stale.length;
}

export type AdminAction = "pack" | "ship" | "deliver" | "refund" | "cancel";

const TRANSITIONS: Record<AdminAction, { from: OrderStatus[]; to: OrderStatus }> = {
  pack: { from: ["paid"], to: "packed" },
  ship: { from: ["paid", "packed"], to: "shipped" },
  deliver: { from: ["paid", "packed", "shipped"], to: "delivered" },
  refund: { from: ["paid", "packed", "shipped", "delivered"], to: "refunded" },
  cancel: { from: ["pending_payment"], to: "cancelled" },
};

export async function applyAdminAction(
  db: Db,
  orderId: string,
  action: AdminAction,
  opts: { trackingUrl?: string | null; now?: Date } = {},
): Promise<Order> {
  const now = opts.now ?? new Date();
  const rule = TRANSITIONS[action];
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!order) throw new TransitionError("Order not found");
    if (!rule.from.includes(order.status)) {
      throw new TransitionError(`Can't ${action} an order that is ${order.status.replace("_", " ")}`);
    }
    const stamp: Partial<Order> = { status: rule.to, updatedAt: now };
    if (rule.to === "packed") stamp.packedAt = now;
    if (rule.to === "shipped") {
      stamp.shippedAt = now;
      stamp.trackingUrl = opts.trackingUrl ?? null;
    }
    if (rule.to === "delivered") stamp.deliveredAt = now;
    if (rule.to === "refunded") stamp.refundedAt = now;
    if (rule.to === "cancelled") {
      stamp.cancelledAt = now;
      await releaseReservations(tx, order.id, now);
    }
    const [updated] = await tx.update(orders).set(stamp).where(eq(orders.id, order.id)).returning();
    return updated!;
  });
}

async function withItems(db: Db, order: Order | undefined): Promise<OrderWithItems | null> {
  if (!order) return null;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(asc(orderItems.id));
  return { ...order, items };
}

export async function getOrderByPublicId(db: Db, publicId: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(publicId)) return null;
  const [order] = await db.select().from(orders).where(eq(orders.publicId, publicId));
  return withItems(db, order);
}

export async function getOrderById(db: Db, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [order] = await db.select().from(orders).where(eq(orders.id, id));
  return withItems(db, order);
}

function likePattern(q: string) {
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

export async function listOrders(db: Db, opts: { status?: OrderStatus; q?: string; limit?: number } = {}) {
  const conditions = [];
  if (opts.status) conditions.push(eq(orders.status, opts.status));
  if (opts.q && opts.q.trim()) {
    const p = likePattern(opts.q.trim().slice(0, 60));
    conditions.push(or(ilike(orders.number, p), ilike(orders.customerName, p), ilike(orders.phone, p)));
  }
  return db
    .select()
    .from(orders)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(Math.min(opts.limit ?? 200, 1000));
}

/** Quantities to send to the printer: paid + packed orders, per design and size. */
export async function sizeTotals(db: Db) {
  return db
    .select({
      productCode: orderItems.productCode,
      productName: orderItems.productName,
      size: orderItems.size,
      qty: sql<number>`sum(${orderItems.qty})::int`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(inArray(orders.status, ["paid", "packed"]))
    .groupBy(orderItems.productCode, orderItems.productName, orderItems.size)
    .orderBy(asc(orderItems.productCode), asc(orderItems.size));
}
