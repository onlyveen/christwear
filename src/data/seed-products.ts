import type { Product, Size } from "./products";

// Written to the database only when the products table is empty. The launch
// designs also arrive through migration drizzle/0002_launch-designs.sql; after
// that, edit designs in /admin/products.
const fabric = "200 GSM combed cotton, bio-washed, regular fit.";
const launch = { collection: "launch-drop", pricePaise: 39900, compareAtPaise: 59900, status: "preorder", shipsBy: "20 Jan" } as const;
const sizes: Size[] = ["S", "M", "L", "XL", "XXL"];
const initialStock: Partial<Record<Size, number>> = { S: 3, M: 6, L: 6, XL: 4, XXL: 1 };

export const seedProducts: (Product & { initialStock: Partial<Record<Size, number>> })[] = [
  {
    ...launch,
    id: "cw-001",
    code: "CW-001",
    slug: "signature-tee",
    name: "Signature Tee.",
    sizes,
    images: [
      { src: "/products/cw-001-1.jpg", alt: "White Signature tee on a mannequin, with the blue The Christ Wear logo on the chest" },
      { src: "/products/cw-001-2.jpg", alt: "White Signature tee laid flat, with the small blue The Christ Wear logo on the left chest" },
    ],
    story:
      "The Christ Wear heart logo, small on the chest of a clean white tee. Easy to wear every day, and a quiet way to say whose you are.",
    fabric,
    position: 1,
    initialStock,
  },
  {
    ...launch,
    id: "cw-002",
    code: "CW-002",
    slug: "seek-him-first-tee",
    name: "Seek Him First Tee.",
    sizes,
    images: [
      { src: "/products/cw-002-1.jpg", alt: "Cream Seek Him First tee on a mannequin, with the words lettered inside a red heart" },
      { src: "/products/cw-002-2.jpg", alt: "Cream Seek Him First tee laid flat, with the red heart lettering across the chest" },
    ],
    story: "Matthew 6:33, hand-lettered inside a bold red heart. A daily reminder of what comes first.",
    fabric,
    position: 2,
    initialStock,
  },
  {
    ...launch,
    id: "cw-003",
    code: "CW-003",
    slug: "shepherd-tee",
    name: "Shepherd Tee.",
    nameNative: "యెహోవా నా కాపరి",
    sizes,
    images: [
      { src: "/products/cw-003-1.jpg", alt: "Black Shepherd tee on a mannequin, with The Lord is my Shepherd in gold beside a shepherd's staff" },
      { src: "/products/cw-003-2.jpg", alt: "Black Shepherd tee laid flat, with the gold staff and lettering across the chest" },
    ],
    story: "Psalm 23:1. The Lord is my Shepherd, lettered in gold beside a shepherd's staff, on black.",
    fabric,
    position: 3,
    initialStock,
  },
  {
    ...launch,
    id: "cw-004",
    code: "CW-004",
    slug: "god-is-bigger-tee",
    name: "God Is Bigger Tee.",
    sizes,
    images: [
      { src: "/products/cw-004-1.jpg", alt: "Lilac God is so much bigger than tee on a mannequin, with hand-drawn doodles" },
      { src: "/products/cw-004-2.jpg", alt: "Lilac tee laid flat: God is so much bigger than, surrounded by your doubt, your fears, your past and your regrets" },
    ],
    story: "God is so much bigger than your doubt, your fears, your past and your regrets. Hand-drawn doodles on soft lilac.",
    fabric,
    position: 4,
    initialStock,
  },
];
