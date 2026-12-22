import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { orders, reservations } from "@/lib/db/schema";
import type { Db } from "@/lib/db/types";
import { getAvailability, OutOfStockError } from "@/lib/inventory";
import {
  AmountMismatchError,
  applyAdminAction,
  cancelStaleOrders,
  createCheckout,
  getOrderByPublicId,
  markOrderPaid,
  RateLimitError,
  sizeTotals,
  TransitionError,
} from "@/lib/orders";
import { CartError } from "@/lib/pricing";
import { site } from "@/config/site";
import { processRazorpayEvent } from "@/lib/webhooks";
import { checkoutInput, fakeGateway, minutes, testDb } from "./helpers";

const T0 = new Date("2027-01-05T10:00:00Z");
const XXL = "cw-001-XXL"; // seeded with 1 unit
const M = "cw-001-M"; // seeded with 6 units

async function available(db: Db, sku: string, now: Date) {
  return (await getAvailability(db, [sku], now)).get(sku)!.available;
}

describe("checkout, payment and stock", () => {
  let db: Db;
  beforeEach(async () => {
    db = await testDb();
  });

  it("prices on the server and opens a gateway order for the exact total", async () => {
    const { gateway, calls } = fakeGateway();
    const res = await createCheckout(db, gateway, checkoutInput([{ productId: "cw-001", size: "M", qty: 2 }]), { now: T0 });
    expect(res.amountPaise).toBe(2 * 39900 + site.shippingPaise);
    expect(calls[0]!.amountPaise).toBe(res.amountPaise);
    const order = await getOrderByPublicId(db, res.publicId);
    expect(order?.status).toBe("pending_payment");
    expect(order?.razorpayOrderId).toBe(res.razorpayOrderId);
    expect(order?.items).toHaveLength(1);
  });

  it("pickup has no shipping fee and stores no address", async () => {
    const { gateway } = fakeGateway();
    const res = await createCheckout(
      db,
      gateway,
      checkoutInput([{ productId: "cw-002", size: "L", qty: 1 }], { deliveryMethod: "pickup", address: undefined }),
      { now: T0 },
    );
    expect(res.amountPaise).toBe(39900);
    const order = await getOrderByPublicId(db, res.publicId);
    expect(order?.address).toBeNull();
  });

  it("holds stock so a second buyer can't take the last unit", async () => {
    const { gateway } = fakeGateway();
    await createCheckout(db, gateway, checkoutInput([{ productId: "cw-001", size: "XXL", qty: 1 }]), { now: T0 });
    expect(await available(db, XXL, T0)).toBe(0);
    await expect(
      createCheckout(db, gateway, checkoutInput([{ productId: "cw-001", size: "XXL", qty: 1 }]), { now: T0 }),
    ).rejects.toBeInstanceOf(OutOfStockError);
    // The failed attempt left nothing behind.
    expect(await db.select().from(orders)).toHaveLength(1);
  });

  it("frees stock automatically once the hold expires", async () => {
    const { gateway } = fakeGateway();
    await createCheckout(db, gateway, checkoutInput([{ productId: "cw-001", size: "XXL", qty: 1 }]), { now: T0 });
    const later = new Date(T0.getTime() + minutes(21));
    expect(await available(db, XXL, later)).toBe(1);
    await expect(
      createCheckout(db, gateway, checkoutInput([{ productId: "cw-001", size: "XXL", qty: 1 }]), { now: later }),
    ).resolves.toBeTruthy();
  });

  it("marks paid once, from either the browser callback or the webhook", async () => {
    const { gateway } = fakeGateway();
    const res = await createCheckout(db, gateway, checkoutInput([{ productId: "cw-001", size: "M", qty: 2 }]), { now: T0 });
    const t1 = new Date(T0.getTime() + minutes(2));

    const first = await markOrderPaid(db, { razorpayOrderId: res.razorpayOrderId, razorpayPaymentId: "pay_ABC123456" }, t1);
    expect(first?.transitioned).toBe(true);

    const webhook = await processRazorpayEvent(
      db,
      "evt_1",
      {
        event: "order.paid",
        payload: {
          payment: { entity: { id: "pay_ABC123456", order_id: res.razorpayOrderId, amount: res.amountPaise, currency: "INR" } },
          order: { entity: { id: res.razorpayOrderId, amount_paid: res.amountPaise, currency: "INR" } },
        },
      },
      t1,
    );
    expect(webhook.outcome).toBe("already_paid");

    const dup = await processRazorpayEvent(db, "evt_1", { event: "order.paid" }, t1);
    expect(dup.outcome).toBe("duplicate");

    // Stock moved exactly once: 6 - 2 = 4.
    const inv = (await getAvailability(db, [M], t1)).get(M)!;
    expect(inv.onHand).toBe(4);
    expect(inv.held).toBe(0);
  });

  it("webhook alone completes the order if the browser closed", async () => {
    const { gateway } = fakeGateway();
    const res = await createCheckout(db, gateway, checkoutInput([{ productId: "cw-002", size: "S", qty: 1 }]), { now: T0 });
    const out = await processRazorpayEvent(
      db,
      "evt_2",
      {
        event: "payment.captured",
        payload: { payment: { entity: { id: "pay_ZZZ999999", order_id: res.razorpayOrderId, amount: res.amountPaise, currency: "INR" } } },
      },
      T0,
    );
    expect(out.outcome).toBe("paid");
    expect((await getOrderByPublicId(db, res.publicId))?.status).toBe("paid");
  });

  it("refuses a payment whose amount doesn't match the order", async () => {
    const { gateway } = fakeGateway();
    const res = await createCheckout(db, gateway, checkoutInput([{ productId: "cw-002", size: "S", qty: 1 }]), { now: T0 });
    await expect(
      markOrderPaid(db, { razorpayOrderId: res.razorpayOrderId, razorpayPaymentId: "pay_X12345678", amountPaise: 100 }, T0),
    ).rejects.toBeInstanceOf(AmountMismatchError);
    expect((await getOrderByPublicId(db, res.publicId))?.status).toBe("pending_payment");
  });

  it("accepts a late payment but flags a stock issue if the unit was resold", async () => {
    const { gateway } = fakeGateway();
    const a = await createCheckout(db, gateway, checkoutInput([{ productId: "cw-001", size: "XXL", qty: 1 }]), { now: T0 });
    const later = new Date(T0.getTime() + minutes(25));
    const b = await createCheckout(db, gateway, checkoutInput([{ productId: "cw-001", size: "XXL", qty: 1 }]), { now: later });
    await markOrderPaid(db, { razorpayOrderId: b.razorpayOrderId, razorpayPaymentId: "pay_B12345678" }, later);
    const lateA = await markOrderPaid(db, { razorpayOrderId: a.razorpayOrderId, razorpayPaymentId: "pay_A12345678" }, later);
    expect(lateA?.transitioned).toBe(true);
    expect(lateA?.order.stockIssue).toBe(true);
  });

  it("cleans up abandoned checkouts", async () => {
    const { gateway } = fakeGateway();
    const res = await createCheckout(db, gateway, checkoutInput([{ productId: "cw-001", size: "L", qty: 1 }]), { now: T0 });
    expect(await cancelStaleOrders(db, new Date(T0.getTime() + minutes(30)))).toBe(0);
    expect(await cancelStaleOrders(db, new Date(T0.getTime() + minutes(90)))).toBe(1);
    const order = await getOrderByPublicId(db, res.publicId);
    expect(order?.status).toBe("cancelled");
    const held = await db.select().from(reservations).where(eq(reservations.orderId, order!.id));
    expect(held.every((r) => r.status === "released")).toBe(true);
  });

  it("releases stock and cancels if the gateway is down", async () => {
    const { gateway } = fakeGateway({ fail: true });
    await expect(
      createCheckout(db, gateway, checkoutInput([{ productId: "cw-001", size: "XXL", qty: 1 }]), { now: T0 }),
    ).rejects.toThrow("gateway down");
    expect(await available(db, XXL, T0)).toBe(1);
    const [o] = await db.select().from(orders);
    expect(o?.status).toBe("cancelled");
  });

  it("limits unfinished checkouts per IP", async () => {
    const { gateway } = fakeGateway();
    for (let i = 0; i < 5; i++) {
      await createCheckout(db, gateway, checkoutInput([{ productId: "cw-001", size: "M", qty: 1 }]), { now: T0, ipHash: "ip1" });
    }
    await expect(
      createCheckout(db, gateway, checkoutInput([{ productId: "cw-002", size: "M", qty: 1 }]), { now: T0, ipHash: "ip1" }),
    ).rejects.toBeInstanceOf(RateLimitError);
    await expect(
      createCheckout(db, gateway, checkoutInput([{ productId: "cw-002", size: "M", qty: 1 }]), { now: T0, ipHash: "ip2" }),
    ).resolves.toBeTruthy();
  });

  it("rejects unknown products, bad sizes and oversized orders", async () => {
    const { gateway } = fakeGateway();
    await expect(
      createCheckout(db, gateway, checkoutInput([{ productId: "cw-999", size: "M", qty: 1 }]), { now: T0 }),
    ).rejects.toBeInstanceOf(CartError);
    await expect(
      createCheckout(
        db,
        gateway,
        checkoutInput([
          { productId: "cw-001", size: "M", qty: 6 },
          { productId: "cw-001", size: "M", qty: 6 },
        ]),
        { now: T0 },
      ),
    ).rejects.toBeInstanceOf(CartError);
  });

  it("enforces the order status flow in the admin", async () => {
    const { gateway } = fakeGateway();
    const res = await createCheckout(db, gateway, checkoutInput([{ productId: "cw-001", size: "M", qty: 3 }]), { now: T0 });
    const order = (await getOrderByPublicId(db, res.publicId))!;
    await expect(applyAdminAction(db, order.id, "ship")).rejects.toBeInstanceOf(TransitionError);
    await markOrderPaid(db, { razorpayOrderId: res.razorpayOrderId, razorpayPaymentId: "pay_Q12345678" }, T0);
    await applyAdminAction(db, order.id, "pack");
    const shipped = await applyAdminAction(db, order.id, "ship", { trackingUrl: "https://track.example/1" });
    expect(shipped.status).toBe("shipped");
    expect(shipped.trackingUrl).toBe("https://track.example/1");
    const totals = await sizeTotals(db);
    expect(totals).toEqual([]); // shipped orders are no longer "to print"
  });

  it("totals paid sizes per design for the printer", async () => {
    const { gateway } = fakeGateway();
    const a = await createCheckout(db, gateway, checkoutInput([{ productId: "cw-001", size: "M", qty: 2 }]), { now: T0 });
    const b = await createCheckout(
      db,
      gateway,
      checkoutInput([
        { productId: "cw-001", size: "M", qty: 1 },
        { productId: "cw-002", size: "L", qty: 1 },
      ]),
      { now: T0 },
    );
    await createCheckout(db, gateway, checkoutInput([{ productId: "cw-002", size: "S", qty: 1 }]), { now: T0 }); // unpaid
    await markOrderPaid(db, { razorpayOrderId: a.razorpayOrderId, razorpayPaymentId: "pay_A00000001" }, T0);
    await markOrderPaid(db, { razorpayOrderId: b.razorpayOrderId, razorpayPaymentId: "pay_B00000001" }, T0);
    const totals = await sizeTotals(db);
    expect(totals.map((t) => [t.productCode, t.size, Number(t.qty)])).toEqual([
      ["CW-001", "M", 3],
      ["CW-002", "L", 1],
    ]);
  });
});
