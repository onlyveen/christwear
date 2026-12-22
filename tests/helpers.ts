import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "@/lib/db/schema";
import type { Db } from "@/lib/db/types";
import type { PaymentGateway } from "@/lib/razorpay";
import { seedInventory } from "@/lib/seed";
import type { CheckoutInput } from "@/lib/validation";

/** Fresh in-memory Postgres with the real migrations applied. */
export async function testDb(): Promise<Db> {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });
  await seedInventory(db as unknown as Db);
  return db as unknown as Db;
}

export function fakeGateway(opts: { fail?: boolean } = {}) {
  let n = 0;
  const calls: { amountPaise: number; receipt: string }[] = [];
  const gateway: PaymentGateway = {
    async createOrder({ amountPaise, receipt }) {
      calls.push({ amountPaise, receipt });
      if (opts.fail) throw new Error("gateway down");
      n += 1;
      return { id: `order_TEST${String(n).padStart(8, "0")}`, amount: amountPaise, currency: "INR" };
    },
  };
  return { gateway, calls };
}

export function checkoutInput(lines: CheckoutInput["lines"], overrides: Partial<CheckoutInput> = {}): CheckoutInput {
  return {
    name: "Test Buyer",
    phone: "+919876543210",
    email: "buyer@example.com",
    deliveryMethod: "ship",
    address: { line1: "12 Church Street", line2: "", city: "Bengaluru", state: "Karnataka", pincode: "560001" },
    note: "",
    lines,
    ...overrides,
  };
}

export const minutes = (m: number) => m * 60_000;
