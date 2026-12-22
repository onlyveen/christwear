import type { Product, Size } from "./products";

// Written to the database once, when the products table is empty (first deploy
// or a fresh local database). After that, edit designs in /admin/products.
export const seedProducts: (Product & { initialStock: Partial<Record<Size, number>> })[] = [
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
    position: 1,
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
    position: 2,
    initialStock: { S: 3, M: 6, L: 6, XL: 4, XXL: 1 },
  },
];
