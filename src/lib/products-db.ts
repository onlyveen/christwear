// Catalog reads and writes against the database. No Next.js imports, so the
// checkout code and the tests can use it directly; pages use ./catalog.ts,
// which caches these reads.
import { and, asc, eq, inArray, lt, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { IMAGE_SRC, PRODUCT_STATUSES, SIZES, type Product, type ProductImage, type Size } from "@/data/products";
import { seedProducts } from "@/data/seed-products";
import { images, inventory, products, type ProductRow } from "./db/schema";
import type { Db, Tx } from "./db/types";
import { randomToken } from "./security";

export function rowToProduct(r: ProductRow): Product {
  return {
    id: r.id,
    code: r.code,
    slug: r.slug,
    name: r.name,
    nameNative: r.nameNative ?? undefined,
    collection: r.collection,
    pricePaise: r.pricePaise,
    compareAtPaise: r.compareAtPaise ?? undefined,
    status: r.status,
    shipsBy: r.shipsBy ?? undefined,
    sizes: SIZES.filter((s) => r.sizes.includes(s)),
    images: r.images,
    story: r.story,
    fabric: r.fabric,
    position: r.position,
  };
}

export async function listAllProducts(db: Db | Tx): Promise<Product[]> {
  const rows = await db.select().from(products).orderBy(asc(products.position), asc(products.id));
  return rows.map(rowToProduct);
}

export async function getProductsByIds(db: Db | Tx, ids: string[]): Promise<Map<string, Product>> {
  if (ids.length === 0) return new Map();
  const rows = await db.select().from(products).where(inArray(products.id, [...new Set(ids)]));
  return new Map(rows.map((r) => [r.id, rowToProduct(r)]));
}

export async function getProductById(db: Db | Tx, id: string): Promise<Product | undefined> {
  const [row] = await db.select().from(products).where(eq(products.id, id));
  return row ? rowToProduct(row) : undefined;
}

// ---------------------------------------------------------------- seeding

/** Writes the starter designs, only when the table is empty, so edits and hidden designs are never undone. */
export async function seedCatalog(db: Db): Promise<number> {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(products);
  if (Number(n) > 0) return 0;
  await db.insert(products).values(
    seedProducts.map((p) => ({
      id: p.id,
      code: p.code,
      slug: p.slug,
      name: p.name,
      nameNative: p.nameNative ?? null,
      collection: p.collection,
      pricePaise: p.pricePaise,
      compareAtPaise: p.compareAtPaise ?? null,
      status: p.status,
      shipsBy: p.shipsBy ?? null,
      sizes: p.sizes,
      images: p.images,
      story: p.story,
      fabric: p.fabric,
      position: p.position,
    })),
  );
  return seedProducts.length;
}

/** A stock row for every size of every design. New rows start at the seed amount or 0; existing rows are never touched. */
export async function ensureInventory(db: Db | Tx, only?: Product[]): Promise<number> {
  const list = only ?? (await listAllProducts(db));
  const rows = list.flatMap((p) => {
    const seed = seedProducts.find((s) => s.id === p.id)?.initialStock ?? {};
    return p.sizes.map((size) => ({ sku: `${p.id}-${size}`, productId: p.id, size, onHand: seed[size] ?? 0 }));
  });
  if (rows.length === 0) return 0;
  const inserted = await db.insert(inventory).values(rows).onConflictDoNothing().returning({ sku: inventory.sku });
  return inserted.length;
}

// ---------------------------------------------------------------- admin edits

const rupees = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,6}$/, `${label}: whole rupees, numbers only`)
    .transform((v) => Number(v) * 100);

export const productFormSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(60, "Name: 60 characters at most"),
    nameNative: z.string().trim().max(40, "Name in another language: 40 characters at most"),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .max(60)
      .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "Web address: lowercase letters, numbers and dashes only"),
    price: rupees("Price"),
    compareAt: z.union([z.literal("").transform(() => undefined), rupees("Original price")]),
    status: z.enum(PRODUCT_STATUSES),
    shipsBy: z.string().trim().max(20, "Ships by: 20 characters at most"),
    sizes: z.array(z.enum(SIZES)).min(1, "Pick at least one size"),
    story: z.string().trim().max(600, "Story: 600 characters at most"),
    fabric: z.string().trim().max(200, "Fabric: 200 characters at most"),
    position: z.coerce.number().int().min(0).max(9999),
    images: z
      .array(z.object({ src: z.string().regex(IMAGE_SRC, "Unknown photo"), alt: z.string().trim().max(200) }))
      .max(8, "8 photos at most"),
  })
  .refine((v) => v.compareAt === undefined || v.compareAt > v.price, {
    message: "Original price must be higher than the price (leave it empty for no strike-through)",
    path: ["compareAt"],
  });

export type ProductForm = z.output<typeof productFormSchema>;

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export class ProductSaveError extends Error {}

async function nextId(tx: Tx): Promise<{ id: string; code: string }> {
  const rows = await tx.select({ id: products.id }).from(products);
  const max = rows.reduce((m, r) => Math.max(m, Number(/^cw-(\d+)$/.exec(r.id)?.[1] ?? 0)), 0);
  const n = String(max + 1).padStart(3, "0");
  return { id: `cw-${n}`, code: `CW-${n}` };
}

function cleanImages(list: ProductImage[], name: string): ProductImage[] {
  const title = name.replace(/\.$/, "");
  return list.map((img, i) => ({
    src: img.src,
    alt: img.alt || `${title}, photo ${i + 1}`,
  }));
}

/** Create (id undefined) or update a design. Returns its id. Stock rows for new sizes are added at 0. */
export async function saveProduct(db: Db, id: string | undefined, form: ProductForm): Promise<string> {
  const uploaded = form.images.filter((i) => i.src.startsWith("/img/")).map((i) => i.src.slice(5));
  if (uploaded.length > 0) {
    const found = await db.select({ id: images.id }).from(images).where(inArray(images.id, uploaded));
    if (found.length !== new Set(uploaded).size) throw new ProductSaveError("A photo is missing. Upload it again.");
  }

  return db.transaction(async (tx) => {
    const slug = form.slug || slugify(form.name);
    if (!slug) throw new ProductSaveError("Add a web address (letters or numbers).");
    const clash = await tx
      .select({ id: products.id })
      .from(products)
      .where(id ? and(eq(products.slug, slug), ne(products.id, id)) : eq(products.slug, slug));
    if (clash.length > 0) throw new ProductSaveError(`Another design already uses the web address “${slug}”.`);

    const values = {
      slug,
      name: form.name,
      nameNative: form.nameNative || null,
      pricePaise: form.price,
      compareAtPaise: form.compareAt ?? null,
      status: form.status,
      shipsBy: form.shipsBy || null,
      sizes: SIZES.filter((s) => form.sizes.includes(s)) as Size[],
      images: cleanImages(form.images, form.name),
      story: form.story,
      fabric: form.fabric,
      position: form.position,
      updatedAt: new Date(),
    };

    let saved: ProductRow | undefined;
    if (id) {
      [saved] = await tx.update(products).set(values).where(eq(products.id, id)).returning();
      if (!saved) throw new ProductSaveError("That design no longer exists.");
    } else {
      const next = await nextId(tx);
      [saved] = await tx
        .insert(products)
        .values({ ...next, ...values })
        .returning();
    }
    await ensureInventory(tx, [rowToProduct(saved!)]);
    return saved!.id;
  });
}

// ---------------------------------------------------------------- photos

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

/** The real type from the file's first bytes; the browser's claim is ignored. SVG is never accepted. */
export function sniffImage(b: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length >= 8 && png.every((v, i) => b[i] === v)) return "image/png";
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function storeImage(db: Db, data: Uint8Array): Promise<{ id: string; src: string }> {
  if (data.length === 0) throw new ProductSaveError("That file is empty.");
  if (data.length > MAX_IMAGE_BYTES) throw new ProductSaveError("Photo is too large (4 MB at most).");
  const contentType = sniffImage(data);
  if (!contentType) throw new ProductSaveError("Use a JPG, PNG or WebP photo.");
  const id = randomToken(18);
  await db.insert(images).values({ id, contentType, bytes: data.length, data });
  return { id, src: `/img/${id}` };
}

export async function getImage(db: Db, id: string) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(id)) return undefined;
  const [row] = await db
    .select({ contentType: images.contentType, data: images.data })
    .from(images)
    .where(eq(images.id, id));
  return row;
}

/** Uploads that were never saved onto a design, older than a day. */
export async function deleteOrphanImages(db: Db, now: Date = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - 24 * 3600_000);
  const used = sql`(select substring(e->>'src' from 6) from ${products}, jsonb_array_elements(${products.images}) e where e->>'src' like '/img/%')`;
  const gone = await db
    .delete(images)
    .where(and(lt(images.createdAt, cutoff), sql`${images.id} not in ${used}`))
    .returning({ id: images.id });
  return gone.length;
}
