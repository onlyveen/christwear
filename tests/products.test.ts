import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { images, inventory, products } from "@/lib/db/schema";
import type { Db } from "@/lib/db/types";
import { createCheckout } from "@/lib/orders";
import { CartError } from "@/lib/pricing";
import {
  deleteOrphanImages,
  getProductById,
  listAllProducts,
  ProductSaveError,
  productFormSchema,
  saveProduct,
  seedCatalog,
  sniffImage,
  storeImage,
  type ProductForm,
} from "@/lib/products-db";
import { seedInventory } from "@/lib/seed";
import { checkoutInput, fakeGateway, testDb } from "./helpers";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
const WEBP = new TextEncoder().encode("RIFF\x00\x00\x00\x00WEBPVP8 ");

function form(overrides: Record<string, unknown> = {}): ProductForm {
  const parsed = productFormSchema.parse({
    name: "Faith Tee.",
    nameNative: "విశ్వాసం",
    slug: "",
    price: "499",
    compareAt: "",
    status: "preorder",
    shipsBy: "1 Feb",
    sizes: ["M", "L"],
    story: "Faith.",
    fabric: "Cotton.",
    position: "3",
    images: [],
    ...overrides,
  });
  return parsed;
}

describe("catalog in the database", () => {
  let db: Db;
  beforeEach(async () => {
    db = await testDb(); // migrations + starter designs + stock rows
  });

  it("has the nine designs in shop order with stock, and seeding never adds them twice", async () => {
    const all = await listAllProducts(db);
    expect(all.map((p) => p.slug)).toEqual([
      "god-is-bigger-tee",
      "signature-crop-tee",
      "signature-tee",
      "shepherd-crop-tee",
      "shepherd-tee",
      "seek-him-first-tee",
      "seek-him-first-crop-tee",
      "come-and-see-tee",
      "come-and-see-crop-tee",
    ]);
    expect(all.every((p) => p.images[0]?.src.endsWith("-mannequin.jpg"))).toBe(true);
    expect(await seedCatalog(db)).toBe(0);
    expect((await seedInventory(db)).skus).toBe(0);
    expect((await db.select().from(inventory)).length).toBe(45);
  });

  it("creates a design with the next code, a web address from its name, and zero stock for its sizes", async () => {
    const id = await saveProduct(db, undefined, form());
    expect(id).toBe("cw-010");
    const p = (await getProductById(db, id))!;
    expect(p).toMatchObject({ code: "CW-010", slug: "faith-tee", pricePaise: 49900, sizes: ["M", "L"], position: 3 });
    const stock = await db.select().from(inventory).where(eq(inventory.productId, id));
    expect(stock.map((s) => [s.size, s.onHand]).sort()).toEqual([
      ["L", 0],
      ["M", 0],
    ]);
  });

  it("refuses a web address another design uses", async () => {
    await expect(saveProduct(db, undefined, form({ slug: "signature-tee" }))).rejects.toThrow(ProductSaveError);
    // …but a design may keep its own
    await expect(saveProduct(db, "cw-001", form({ slug: "signature-tee", name: "Signature Tee." }))).resolves.toBe("cw-001");
  });

  it("checks prices and sizes in the form", () => {
    const bad = (o: Record<string, unknown>) => productFormSchema.safeParse({ ...form(), price: "499", compareAt: "", position: "1", ...o }).success;
    expect(bad({ price: "4.99" })).toBe(false);
    expect(bad({ price: "abc" })).toBe(false);
    expect(bad({ compareAt: "499" })).toBe(false); // must be higher than the price
    expect(bad({ compareAt: "599" })).toBe(true);
    expect(bad({ sizes: [] })).toBe(false);
    expect(bad({ sizes: ["XXXL"] })).toBe(false);
    expect(bad({ images: [{ src: "https://evil.example/x.jpg", alt: "" }] })).toBe(false);
    expect(bad({ images: [{ src: "/img/../../etc/passwd", alt: "" }] })).toBe(false);
  });

  it("only accepts real JPEG, PNG and WebP photos", async () => {
    expect(sniffImage(JPEG)).toBe("image/jpeg");
    expect(sniffImage(PNG)).toBe("image/png");
    expect(sniffImage(WEBP)).toBe("image/webp");
    expect(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("<html>"))).toBeNull();
    await expect(storeImage(db, new TextEncoder().encode("<svg/>"))).rejects.toThrow(ProductSaveError);
    await expect(storeImage(db, new Uint8Array(4 * 1024 * 1024 + 1))).rejects.toThrow(/too large/);
    const { src } = await storeImage(db, JPEG);
    expect(src).toMatch(/^\/img\/[A-Za-z0-9_-]{24}$/);
  });

  it("saves uploaded photos in order and fills in missing descriptions", async () => {
    const a = await storeImage(db, JPEG);
    const b = await storeImage(db, PNG);
    await saveProduct(db, "cw-001", form({ name: "Signature Tee.", slug: "signature-tee", images: [{ src: b.src, alt: "" }, { src: a.src, alt: "Front" }] }));
    const p = (await getProductById(db, "cw-001"))!;
    expect(p.images).toEqual([
      { src: b.src, alt: "Signature Tee, photo 1" },
      { src: a.src, alt: "Front" },
    ]);
  });

  it("refuses a photo that was never uploaded", async () => {
    await expect(
      saveProduct(db, "cw-001", form({ images: [{ src: "/img/AAAAAAAAAAAAAAAAAAAAAAAA", alt: "" }] })),
    ).rejects.toThrow(/missing/);
  });

  it("charges the price saved in the admin, and hidden designs can't be bought", async () => {
    await saveProduct(db, "cw-001", form({ name: "Signature Tee.", slug: "signature-tee", price: "549", sizes: ["S", "M", "L", "XL", "XXL"] }));
    const { gateway } = fakeGateway();
    const res = await createCheckout(db, gateway, checkoutInput([{ productId: "cw-001", size: "M", qty: 1 }]));
    expect(res.amountPaise).toBe(54900); // free shipping

    await saveProduct(db, "cw-002", form({ name: "Seek Him First Tee.", slug: "seek-him-first-tee", status: "hidden" }));
    await expect(
      createCheckout(db, gateway, checkoutInput([{ productId: "cw-002", size: "M", qty: 1 }])),
    ).rejects.toThrow(CartError);
  });

  it("removes day-old uploads that no design uses, and keeps the rest", async () => {
    const used = await storeImage(db, JPEG);
    const orphan = await storeImage(db, PNG);
    const fresh = await storeImage(db, WEBP);
    await saveProduct(db, "cw-001", form({ name: "Signature Tee.", slug: "signature-tee", images: [{ src: used.src, alt: "x" }] }));
    const old = new Date(Date.now() - 2 * 24 * 3600_000);
    for (const id of [used.id, orphan.id]) await db.update(images).set({ createdAt: old }).where(eq(images.id, id));

    expect(await deleteOrphanImages(db)).toBe(1);
    const left = (await db.select({ id: images.id }).from(images)).map((r) => r.id).sort();
    expect(left).toEqual([used.id, fresh.id].sort());
    expect((await db.select().from(products)).length).toBe(9);
  });
});
