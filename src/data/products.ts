// Product catalog. Stock lives in the database (see `inventory` table);
// `initialStock` is only used by `npm run db:seed` for SKUs that don't exist yet.

export const SIZES = ["S", "M", "L", "XL", "XXL"] as const;
export type Size = (typeof SIZES)[number];

export type ProductStatus = "preorder" | "in_stock" | "sold_out" | "hidden";

export type Product = {
  id: string; // "cw-001"
  code: string; // "CW-001"
  slug: string;
  name: string; // English display name, shown uppercase
  nameNative?: string; // e.g. the Telugu word
  collection: string;
  pricePaise: number;
  compareAtPaise?: number;
  status: ProductStatus;
  shipsBy?: string; // shown for pre-orders, e.g. "20 Jan"
  sizes: Size[];
  images: { src: string; alt: string }[]; // [0] grid image, [1] hover / back
  story: string;
  fabric: string;
  initialStock: Partial<Record<Size, number>>;
};

export const collections: Record<string, { title: string }> = {
  "launch-drop": { title: "Launch Drop" },
};

// TODO(owner): replace placeholders with the real designs and photos.
export const products: Product[] = [
  {
    id: "cw-001",
    code: "CW-001",
    slug: "grace-tee",
    name: "Grace Tee.",
    nameNative: "కృప",
    collection: "launch-drop",
    pricePaise: 39900,
    compareAtPaise: 59900,
    status: "preorder",
    shipsBy: "20 Jan",
    sizes: ["S", "M", "L", "XL", "XXL"],
    images: [
      { src: "/products/cw-001-front.svg", alt: "Black Grace tee, front, with GRACE lettered across the chest" },
      { src: "/products/cw-001-back.svg", alt: "Black Grace tee, back, with a small CW mark below the collar" },
    ],
    story:
      "Krupa — grace. Unearned, undeserved, given anyway. Hand-lettered so the word is the whole design.",
    fabric: "200 GSM combed cotton, bio-washed, regular fit.",
    initialStock: { S: 3, M: 6, L: 6, XL: 4, XXL: 1 },
  },
  {
    id: "cw-002",
    code: "CW-002",
    slug: "hope-tee",
    name: "Hope Tee.",
    nameNative: "నిరీక్షణ",
    collection: "launch-drop",
    pricePaise: 39900,
    compareAtPaise: 59900,
    status: "preorder",
    shipsBy: "20 Jan",
    sizes: ["S", "M", "L", "XL", "XXL"],
    images: [
      { src: "/products/cw-002-front.svg", alt: "Maroon Hope tee, front, with HOPE lettered across the chest" },
      { src: "/products/cw-002-back.svg", alt: "Maroon Hope tee, back, with a small CW mark below the collar" },
    ],
    story:
      "Nireekshana — hope. The kind that waits with its eyes open. A bold single word, front and centre.",
    fabric: "200 GSM combed cotton, bio-washed, regular fit.",
    initialStock: { S: 3, M: 6, L: 6, XL: 4, XXL: 1 },
  },
];

export function visibleProducts(): Product[] {
  return products.filter((p) => p.status !== "hidden");
}

export function getProductBySlug(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug && p.status !== "hidden");
}

export function getProductById(id: string): Product | undefined {
  return products.find((p) => p.id === id);
}

export function skuFor(productId: string, size: Size): string {
  return `${productId}-${size}`;
}

export function isPurchasable(p: Product): boolean {
  return p.status === "preorder" || p.status === "in_stock";
}
