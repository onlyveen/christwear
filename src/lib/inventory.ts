import { and, asc, eq, gt, inArray, ne, sql } from "drizzle-orm";
import { inventory, reservations } from "./db/schema";
import type { Db, Tx } from "./db/types";

export type Availability = { sku: string; productId: string; size: string; onHand: number; held: number; available: number };

export class OutOfStockError extends Error {
  constructor(public shortages: { sku: string; requested: number; available: number }[]) {
    super("Some sizes just sold out.");
  }
}

async function activeHeld(db: Db | Tx, skus: string[] | null, now: Date, excludeOrderId?: string) {
  const conditions = [eq(reservations.status, "held"), gt(reservations.expiresAt, now)];
  if (skus) conditions.push(inArray(reservations.sku, skus));
  if (excludeOrderId) conditions.push(ne(reservations.orderId, excludeOrderId));
  const rows = await db
    .select({ sku: reservations.sku, qty: sql<number>`coalesce(sum(${reservations.qty}), 0)::int` })
    .from(reservations)
    .where(and(...conditions))
    .groupBy(reservations.sku);
  return new Map(rows.map((r) => [r.sku, Number(r.qty)]));
}

/**
 * Stock per SKU. Expired holds are ignored automatically, so an abandoned
 * payment frees its stock as soon as the hold time passes.
 */
export async function getAvailability(db: Db | Tx, skus: string[] | null = null, now: Date = new Date()) {
  if (skus && skus.length === 0) return new Map<string, Availability>();
  const rows = await db
    .select({ sku: inventory.sku, productId: inventory.productId, size: inventory.size, onHand: inventory.onHand })
    .from(inventory)
    .where(skus ? inArray(inventory.sku, skus) : undefined)
    .orderBy(asc(inventory.sku));
  const held = await activeHeld(db, skus, now);
  const result = new Map<string, Availability>();
  for (const r of rows) {
    const h = held.get(r.sku) ?? 0;
    result.set(r.sku, { ...r, held: h, available: Math.max(0, r.onHand - h) });
  }
  return result;
}

/**
 * Reserve stock for an order. Must run inside a transaction: rows are locked
 * in a fixed order (by SKU) so concurrent checkouts can't oversell or deadlock.
 */
export async function reserveStock(
  tx: Tx,
  orderId: string,
  lines: { sku: string; qty: number }[],
  expiresAt: Date,
  now: Date,
) {
  const skus = [...new Set(lines.map((l) => l.sku))].sort();
  const locked = await tx
    .select({ sku: inventory.sku, onHand: inventory.onHand })
    .from(inventory)
    .where(inArray(inventory.sku, skus))
    .orderBy(asc(inventory.sku))
    .for("update");
  const onHand = new Map(locked.map((r) => [r.sku, r.onHand]));
  const held = await activeHeld(tx, skus, now);

  const shortages: OutOfStockError["shortages"] = [];
  for (const line of lines) {
    const available = Math.max(0, (onHand.get(line.sku) ?? 0) - (held.get(line.sku) ?? 0));
    if (!onHand.has(line.sku) || line.qty > available) {
      shortages.push({ sku: line.sku, requested: line.qty, available });
    }
  }
  if (shortages.length) throw new OutOfStockError(shortages);

  await tx.insert(reservations).values(lines.map((l) => ({ orderId, sku: l.sku, qty: l.qty, expiresAt })));
}

/**
 * Turn an order's reservations into real stock movements once it's paid.
 * Returns true if stock went short (payment arrived after the hold expired
 * and someone else bought the last units) so the owner can follow up.
 */
export async function commitReservations(tx: Tx, orderId: string, now: Date): Promise<boolean> {
  const mine = await tx
    .select()
    .from(reservations)
    .where(and(eq(reservations.orderId, orderId), inArray(reservations.status, ["held", "released"])))
    .orderBy(asc(reservations.sku));
  if (mine.length === 0) return false;

  const skus = [...new Set(mine.map((r) => r.sku))].sort();
  const locked = await tx
    .select({ sku: inventory.sku, onHand: inventory.onHand })
    .from(inventory)
    .where(inArray(inventory.sku, skus))
    .orderBy(asc(inventory.sku))
    .for("update");
  const onHand = new Map(locked.map((r) => [r.sku, r.onHand]));
  const othersHeld = await activeHeld(tx, skus, now, orderId);

  let stockIssue = false;
  for (const r of mine) {
    const stillHeld = r.status === "held" && r.expiresAt > now;
    if (!stillHeld) {
      const free = (onHand.get(r.sku) ?? 0) - (othersHeld.get(r.sku) ?? 0);
      if (free < r.qty) stockIssue = true;
    }
    await tx
      .update(inventory)
      .set({ onHand: sql`${inventory.onHand} - ${r.qty}`, updatedAt: now })
      .where(eq(inventory.sku, r.sku));
    onHand.set(r.sku, (onHand.get(r.sku) ?? 0) - r.qty);
    await tx.update(reservations).set({ status: "committed", updatedAt: now }).where(eq(reservations.id, r.id));
  }
  return stockIssue;
}

export async function releaseReservations(tx: Tx, orderId: string, now: Date) {
  await tx
    .update(reservations)
    .set({ status: "released", updatedAt: now })
    .where(and(eq(reservations.orderId, orderId), eq(reservations.status, "held")));
}

/** Owner edits physical stock from the admin. */
export async function setOnHand(db: Db, sku: string, value: number, now: Date = new Date()) {
  if (!Number.isInteger(value) || value < 0 || value > 100_000) throw new Error("Stock must be a whole number ≥ 0");
  const updated = await db
    .update(inventory)
    .set({ onHand: value, updatedAt: now })
    .where(eq(inventory.sku, sku))
    .returning({ sku: inventory.sku });
  if (updated.length === 0) throw new Error("Unknown SKU");
}
