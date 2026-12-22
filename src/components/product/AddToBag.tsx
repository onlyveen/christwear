"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { useBag } from "@/components/bag/BagProvider";
import { site } from "@/config/site";
import type { Size } from "@/data/products";

export type AddToBagProduct = {
  id: string;
  name: string;
  sizes: Size[];
  purchasable: boolean;
};

export function AddToBag({
  product,
  availability,
  loading = false,
}: {
  product: AddToBagProduct;
  /** Units available per size, or null when unknown (stock not loaded). */
  availability: Partial<Record<Size, number>> | null;
  loading?: boolean;
}) {
  const { add } = useBag();
  const [size, setSize] = useState<Size | null>(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const groupName = useId();

  const left = (s: Size) => (availability ? (availability[s] ?? 0) : null);
  const maxQty = size && availability ? Math.min(site.maxQtyPerLine, left(size) ?? 0) : site.maxQtyPerLine;
  const allGone = availability !== null && product.sizes.every((s) => (left(s) ?? 0) <= 0);

  if (!product.purchasable || allGone) {
    return (
      <p className="border border-line px-4 py-3 text-[13px]" role="status">
        Sold out. New drops are announced on Instagram first.
      </p>
    );
  }

  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!size) return;
        add({ productId: product.id, size, qty });
        setAdded(true);
      }}
    >
      <fieldset>
        <legend className="label mb-2 flex w-full justify-between text-muted">
          <span>Size</span>
          {size && availability && (left(size) ?? 0) <= 5 && <span>Only {left(size)} left</span>}
        </legend>
        <div className="grid grid-cols-5 gap-px border border-line bg-line">
          {product.sizes.map((s) => {
            const soldOut = availability !== null && (left(s) ?? 0) <= 0;
            const id = `${groupName}-${s}`;
            return (
              <div key={s} className="relative bg-page">
                <input
                  id={id}
                  type="radio"
                  name={groupName}
                  value={s}
                  checked={size === s}
                  disabled={soldOut || loading}
                  onChange={() => {
                    setSize(s);
                    setQty(1);
                    setAdded(false);
                  }}
                  className="peer sr-only"
                />
                <label
                  htmlFor={id}
                  className="flex h-12 cursor-pointer items-center justify-center text-[13px] font-semibold peer-checked:bg-ink peer-checked:text-white peer-disabled:cursor-not-allowed peer-disabled:text-muted peer-disabled:line-through peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[-3px] peer-focus-visible:outline-ink"
                >
                  {s}
                  {soldOut && <span className="sr-only"> (sold out)</span>}
                </label>
              </div>
            );
          })}
        </div>
      </fieldset>

      <div className="flex items-center gap-3">
        <span className="label text-muted" id={`${groupName}-qty`}>
          Qty
        </span>
        <div className="flex items-center border border-line" role="group" aria-labelledby={`${groupName}-qty`}>
          <button
            type="button"
            className="h-10 w-10 text-lg disabled:opacity-40"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1}
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span className="w-8 text-center tabular-nums" aria-live="polite">
            {qty}
          </span>
          <button
            type="button"
            className="h-10 w-10 text-lg disabled:opacity-40"
            onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
            disabled={qty >= maxQty}
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
      </div>

      <button type="submit" className="btn w-full" disabled={!size || loading}>
        {loading ? "Checking stock…" : size ? "Add to bag" : "Select a size"}
      </button>

      {added && (
        <p className="flex items-center justify-between border border-line px-4 py-3 text-[13px]" role="status">
          <span>
            Added {product.name.replace(/\.$/, "")} · {size}
          </span>
          <Link href="/bag" className="font-semibold underline underline-offset-4">
            View bag
          </Link>
        </p>
      )}
    </form>
  );
}
