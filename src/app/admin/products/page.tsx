import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { STATUS_LABELS } from "@/data/products";
import { requireAdmin } from "@/lib/admin-session";
import { getDb } from "@/lib/db/client";
import { formatINR } from "@/lib/money";
import { listAllProducts } from "@/lib/products-db";

export const metadata: Metadata = { title: "Products" };
export const instant = false;

async function ProductList() {
  await requireAdmin();
  const products = await listAllProducts(getDb());
  if (products.length === 0) return <p className="text-muted">No designs yet.</p>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {products.map((p) => {
        const img = p.images[0];
        return (
          <li key={p.id}>
            <Link href={`/admin/products/${p.id}`} className="grid grid-cols-[88px_1fr] gap-4 border border-line p-3 hover:border-ink">
              <div className="relative h-[110px] w-[88px] bg-white/40">
                {img ? (
                  <Image src={img.src} alt="" fill unoptimized sizes="88px" className="object-contain" />
                ) : (
                  <span className="grid h-full place-items-center text-[11px] text-muted">No photo</span>
                )}
              </div>
              <div className="grid content-start gap-1 text-[13px]">
                <span className="text-[11px] text-muted">{p.code}</span>
                <span className="font-bold uppercase tracking-wide">{p.name}</span>
                {p.nameNative && (
                  <span lang="te" className="font-telugu">
                    {p.nameNative}
                  </span>
                )}
                <span>
                  {formatINR(p.pricePaise)}
                  {p.compareAtPaise && <s className="ml-2 text-muted">{formatINR(p.compareAtPaise)}</s>}
                </span>
                <span className={p.status === "hidden" ? "text-muted" : ""}>{STATUS_LABELS[p.status]}</span>
                <span className="mt-1 text-[12px] underline underline-offset-4">Edit</span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function ProductsPage() {
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-bold">Products</h1>
        <Link href="/admin/products/new" className="btn">
          Add a design
        </Link>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <ProductList />
      </Suspense>
    </div>
  );
}
