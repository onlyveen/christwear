import type { Db } from "./db/types";
import { ensureInventory, seedCatalog } from "./products-db";

/** First run: write the starter designs if the catalog is empty, then add any missing stock rows (never overwrites). */
export async function seedInventory(db: Db): Promise<{ products: number; skus: number }> {
  const productsAdded = await seedCatalog(db);
  const skus = await ensureInventory(db);
  return { products: productsAdded, skus };
}
