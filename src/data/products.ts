// Product types and helpers shared by the server and the browser.
// The catalog itself lives in the database (`products` table) and is edited in
// /admin/products. First-run data is in ./seed-products.ts.

export const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL"] as const;
export type Size = (typeof SIZES)[number];

export const PRODUCT_STATUSES = ["preorder", "in_stock", "sold_out", "hidden"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const STATUS_LABELS: Record<ProductStatus, string> = {
  preorder: "Pre-order",
  in_stock: "In stock",
  sold_out: "Sold out",
  hidden: "Hidden (not on the site)",
};

export type ProductImage = { src: string; alt: string };

export type Product = {
  id: string; // "cw-001"
  code: string; // "CW-001"
  slug: string;
  name: string; // English display name, shown uppercase
  nameNative?: string; // optional name in another language, shown under the name
  collection: string;
  pricePaise: number;
  compareAtPaise?: number;
  status: ProductStatus;
  shipsBy?: string; // shown for pre-orders, e.g. "20 Jan"
  sizes: Size[];
  images: ProductImage[]; // [0] grid image, [1] hover / back
  story: string;
  fabric: string;
  position: number; // order in the shop, lowest first
};

/** The few fields the bag needs in the browser. */
export type BagProduct = Pick<Product, "id" | "slug" | "code" | "name" | "pricePaise" | "sizes"> & {
  purchasable: boolean;
  image?: ProductImage;
};

export const collections: Record<string, { title: string }> = {
  "launch-drop": { title: "Launch Drop" },
};

export function skuFor(productId: string, size: Size): string {
  return `${productId}-${size}`;
}

export function isPurchasable(p: Pick<Product, "status">): boolean {
  return p.status === "preorder" || p.status === "in_stock";
}

export function toBagProduct(p: Product): BagProduct {
  return {
    id: p.id,
    slug: p.slug,
    code: p.code,
    name: p.name,
    pricePaise: p.pricePaise,
    sizes: p.sizes,
    purchasable: isPurchasable(p),
    image: p.images[0],
  };
}

/** Uploaded photos (served from the database) and the launch photos in /public/products. */
export const IMAGE_SRC = /^(\/img\/[A-Za-z0-9_-]{16,64}|\/products\/[a-z0-9-]+\.(svg|png|jpe?g|webp))$/;

export function isSvg(src: string) {
  return src.endsWith(".svg");
}
