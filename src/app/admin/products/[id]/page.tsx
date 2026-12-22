import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin-session";
import { getDb } from "@/lib/db/client";
import { getProductById } from "@/lib/products-db";
import { ProductForm } from "../ProductForm";

export const metadata: Metadata = { title: "Edit design" };
export const instant = false;

async function EditProduct({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const created = (await searchParams).created === "1";
  const product = /^cw-\d{3,6}$/.test(id) ? await getProductById(getDb(), id) : undefined;
  if (!product) notFound();
  return (
    <div className="grid max-w-6xl gap-6">
      <div>
        <Link href="/admin/products" className="text-[12px] text-muted">
          ← Products
        </Link>
        <h1 className="mt-2 text-xl font-bold">
          {product.code} {product.name}
        </h1>
        <p className="mt-1 text-[12px]">
          {product.status === "hidden" ? (
            <span className="text-muted">Hidden: not on the site.</span>
          ) : (
            <Link href={`/p/${product.slug}`} target="_blank" className="underline underline-offset-4">
              View on the site ↗
            </Link>
          )}
        </p>
        {created && <p className="mt-3 text-[13px] text-ok">Design created. Add its stock on the Stock page.</p>}
      </div>
      <ProductForm product={product} />
    </div>
  );
}

export default function EditProductPage(props: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <EditProduct {...props} />
    </Suspense>
  );
}
