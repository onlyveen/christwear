"use client";

import Image from "next/image";
import Link from "next/link";
import { site } from "@/config/site";
import { isSvg } from "@/data/products";
import { formatINR } from "@/lib/money";
import { useBag } from "./BagProvider";

export function useBagSummary() {
  const { lines, products } = useBag();
  const rows = lines.flatMap((l) => {
    const product = products.get(l.productId);
    return product ? [{ ...l, product, lineTotal: product.pricePaise * l.qty }] : [];
  });
  const subtotal = rows.reduce((n, r) => n + r.lineTotal, 0);
  return { rows, subtotal };
}

export function BagView() {
  const { ready, setQty, remove } = useBag();
  const { rows, subtotal } = useBagSummary();

  if (!ready) return <p className="px-5 py-10 text-muted lg:px-10">Loading your bag…</p>;

  if (rows.length === 0) {
    return (
      <div className="px-5 py-16 lg:px-10">
        <p className="text-[15px]">Your bag is empty.</p>
        <Link href="/" className="btn mt-6">
          Shop the drop
        </Link>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_380px]">
      <ul className="border-line lg:border-r">
        {rows.map((r) => (
          <li key={`${r.productId}-${r.size}`} className="grid grid-cols-[96px_1fr] gap-4 border-b border-line p-5 lg:px-10">
            <Link href={`/p/${r.product.slug}`} className="relative h-28 w-24">
              {r.product.image && (
                <Image
                  src={r.product.image.src}
                  alt={r.product.image.alt}
                  fill
                  unoptimized={isSvg(r.product.image.src)}
                  sizes="96px"
                  className="object-contain"
                />
              )}
            </Link>
            <div className="flex flex-col gap-2">
              <div className="flex justify-between gap-4">
                <div>
                  <p className="text-[11px] text-muted">{r.product.code}</p>
                  <p className="text-[12px] font-bold uppercase tracking-wide">{r.product.name}</p>
                  <p className="text-[12px] text-muted">Size {r.size}</p>
                </div>
                <p className="tabular-nums">{formatINR(r.lineTotal)}</p>
              </div>
              <div className="mt-auto flex items-center justify-between">
                <div className="flex items-center border border-line" role="group" aria-label={`Quantity for ${r.product.name} ${r.size}`}>
                  <button
                    type="button"
                    className="h-9 w-9 disabled:opacity-40"
                    onClick={() => setQty(r.productId, r.size, r.qty - 1)}
                    disabled={r.qty <= 1}
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="w-8 text-center tabular-nums">{r.qty}</span>
                  <button
                    type="button"
                    className="h-9 w-9 disabled:opacity-40"
                    onClick={() => setQty(r.productId, r.size, r.qty + 1)}
                    disabled={r.qty >= site.maxQtyPerLine}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
                <button type="button" onClick={() => remove(r.productId, r.size)} className="label text-muted underline underline-offset-4">
                  Remove
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <aside className="p-5 lg:p-10">
        <dl className="grid grid-cols-[1fr_auto] gap-y-2 text-[13px]">
          <dt>Subtotal</dt>
          <dd className="tabular-nums">{formatINR(subtotal)}</dd>
          <dt className="text-muted">Shipping</dt>
          <dd className="text-right text-muted">
            {site.shippingPaise === 0 ? "Free" : formatINR(site.shippingPaise)}
            {site.pickupLabel && " or free pickup"}
          </dd>
        </dl>
        <Link href="/checkout" className="btn mt-6 w-full">
          Checkout
        </Link>
        <p className="mt-4 text-[12px] text-muted">
          Pre-orders are made to order. See <Link href="/refunds" className="underline underline-offset-4">exchanges & refunds</Link>.
        </p>
      </aside>
    </div>
  );
}
