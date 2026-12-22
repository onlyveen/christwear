import { isPurchasable, skuFor, type Product, type Size } from "@/data/products";
import { site } from "@/config/site";
import type { CartLineInput } from "./validation";

export type PricedLine = {
  sku: string;
  productId: string;
  productCode: string;
  productName: string;
  size: Size;
  qty: number;
  unitPaise: number;
  lineTotalPaise: number;
};

export type Totals = {
  lines: PricedLine[];
  subtotalPaise: number;
  shippingPaise: number;
  totalPaise: number;
};

export class CartError extends Error {
  constructor(
    public code: "unknown_product" | "not_available" | "bad_size" | "too_many",
    message: string,
  ) {
    super(message);
  }
}

/**
 * Price a cart using the server-side catalog only (read from the database by
 * the caller). Client-sent prices are never read. Duplicate lines for the same
 * SKU are merged.
 */
export function priceCart(
  input: CartLineInput[],
  deliveryMethod: "ship" | "pickup",
  catalog: Map<string, Product>,
): Totals {
  const merged = new Map<string, PricedLine>();
  for (const line of input) {
    const product = catalog.get(line.productId);
    if (!product || product.status === "hidden") {
      throw new CartError("unknown_product", "One of the items is no longer available.");
    }
    if (!isPurchasable(product)) {
      throw new CartError("not_available", `${product.name} is sold out.`);
    }
    if (!product.sizes.includes(line.size)) {
      throw new CartError("bad_size", `${product.name} isn't available in ${line.size}.`);
    }
    const sku = skuFor(product.id, line.size);
    const existing = merged.get(sku);
    const qty = (existing?.qty ?? 0) + line.qty;
    if (qty > site.maxQtyPerLine) {
      throw new CartError("too_many", `You can order up to ${site.maxQtyPerLine} of each size online.`);
    }
    merged.set(sku, {
      sku,
      productId: product.id,
      productCode: product.code,
      productName: product.name,
      size: line.size,
      qty,
      unitPaise: product.pricePaise,
      lineTotalPaise: product.pricePaise * qty,
    });
  }
  const lines = [...merged.values()].sort((a, b) => a.sku.localeCompare(b.sku));
  const totalQty = lines.reduce((n, l) => n + l.qty, 0);
  if (totalQty > site.maxQtyPerOrder) {
    throw new CartError(
      "too_many",
      `Online orders are limited to ${site.maxQtyPerOrder} tees. For group orders, message us on WhatsApp.`,
    );
  }
  const subtotalPaise = lines.reduce((n, l) => n + l.lineTotalPaise, 0);
  const shippingPaise = deliveryMethod === "ship" ? site.shippingPaise : 0;
  return { lines, subtotalPaise, shippingPaise, totalPaise: subtotalPaise + shippingPaise };
}
