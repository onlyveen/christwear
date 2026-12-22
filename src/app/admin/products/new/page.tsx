import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin-session";
import { getDb } from "@/lib/db/client";
import { listAllProducts } from "@/lib/products-db";
import { ProductForm } from "../ProductForm";

export const metadata: Metadata = { title: "New design" };
export const instant = false;

async function NewProduct() {
  await requireAdmin();
  const all = await listAllProducts(getDb());
  const nextPosition = all.reduce((m, p) => Math.max(m, p.position), 0) + 1;
  return <ProductForm nextPosition={nextPosition} />;
}

export default function NewProductPage() {
  return (
    <div className="grid max-w-6xl gap-6">
      <div>
        <Link href="/admin/products" className="text-[12px] text-muted">
          ← Products
        </Link>
        <h1 className="mt-2 text-xl font-bold">New design</h1>
        <p className="mt-1 text-[12px] text-muted">It starts hidden. Switch the status when it&apos;s ready to show.</p>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <NewProduct />
      </Suspense>
    </div>
  );
}
