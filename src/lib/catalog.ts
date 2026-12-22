import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { toBagProduct, type BagProduct, type Product } from "@/data/products";
import { getDb } from "./db/client";
import { listAllProducts } from "./products-db";

/** Cache tag for everything that shows the catalog. The admin calls updateTag(CATALOG_TAG) after a save. */
export const CATALOG_TAG = "catalog";

// Cached so storefront pages stay static; refreshed the moment a design is
// saved in the admin, and hourly as a safety net.
async function allProducts(): Promise<Product[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  return listAllProducts(getDb());
}

export async function visibleProducts(): Promise<Product[]> {
  return (await allProducts()).filter((p) => p.status !== "hidden");
}

export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  return (await visibleProducts()).find((p) => p.slug === slug);
}

/** Every design the bag might hold, trimmed for the browser. Hidden designs are left out, so they drop from bags. */
export async function bagCatalog(): Promise<BagProduct[]> {
  return (await visibleProducts()).map(toBagProduct);
}

/** Names for the admin stock table (includes hidden designs). */
export async function productNames(): Promise<Map<string, string>> {
  return new Map((await allProducts()).map((p) => [p.id, `${p.code} ${p.name}`]));
}
