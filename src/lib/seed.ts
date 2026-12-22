import { products, skuFor } from "@/data/products";
import { inventory } from "./db/schema";
import type { Db } from "./db/types";

/** Create inventory rows for any SKU that doesn't exist yet. Never overwrites stock. */
export async function seedInventory(db: Db): Promise<number> {
  const rows = products.flatMap((p) =>
    p.sizes.map((size) => ({ sku: skuFor(p.id, size), productId: p.id, size, onHand: p.initialStock[size] ?? 0 })),
  );
  if (rows.length === 0) return 0;
  const inserted = await db.insert(inventory).values(rows).onConflictDoNothing().returning({ sku: inventory.sku });
  return inserted.length;
}
