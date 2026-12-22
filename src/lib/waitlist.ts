import "server-only";
import { count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { products, waitlist } from "./db/schema";
import type { Db } from "./db/types";

export const WAITLIST_PAGE_LIMIT = 500;

/**
 * Add someone to the waitlist. An email already on it keeps its row; only
 * details missing from it are filled in, so nobody can overwrite another
 * person's number by typing their email.
 */
export async function joinWaitlist(
  db: Db,
  entry: { email: string; phone: string | null; productInterest: string | null; ipHash: string },
): Promise<void> {
  await db
    .insert(waitlist)
    .values(entry)
    .onConflictDoUpdate({
      target: waitlist.email,
      set: {
        phone: sql`coalesce(${waitlist.phone}, excluded.phone)`,
        productInterest: sql`coalesce(${waitlist.productInterest}, excluded.product_interest)`,
      },
    });
}

/** Newest first, with the design's name where the interest is a known product code. */
export async function listWaitlist(db: Db, q = "") {
  const term = `%${q.trim().replace(/[\\%_]/g, "\\$&")}%`;
  const digits = q.replace(/\D/g, "");
  const where = q.trim() ? or(ilike(waitlist.email, term), digits.length >= 3 ? ilike(waitlist.phone, `%${digits}%`) : undefined) : undefined;
  const [rows, [totals]] = await Promise.all([
    db
      .select({
        id: waitlist.id,
        email: waitlist.email,
        phone: waitlist.phone,
        productInterest: waitlist.productInterest,
        productName: products.name,
        createdAt: waitlist.createdAt,
      })
      .from(waitlist)
      .leftJoin(products, eq(products.code, waitlist.productInterest))
      .where(where)
      .orderBy(desc(waitlist.createdAt), desc(waitlist.id))
      .limit(WAITLIST_PAGE_LIMIT),
    db.select({ people: count(), phones: count(waitlist.phone) }).from(waitlist),
  ]);
  return { rows, people: Number(totals.people), phones: Number(totals.phones) };
}
