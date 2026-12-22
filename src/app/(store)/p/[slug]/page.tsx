import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { site, storeMode, whatsappLink } from "@/config/site";
import { collections, isPurchasable, skuFor, type Product, type Size } from "@/data/products";
import { getProductBySlug, visibleProducts } from "@/lib/catalog";
import { AddToBag, type AddToBagProduct } from "@/components/product/AddToBag";
import { ProductGallery } from "@/components/product/ProductGallery";
import { Price } from "@/components/product/ProductTile";
import { SubHeader } from "@/components/shell/Shell";
import { SizeChart } from "@/components/SizeChart";
import { WaitlistForm } from "@/components/WaitlistForm";
import { getStockMap } from "@/lib/store-data";

// Designs added in the admin after a deploy have no prerendered page yet: let
// their first visit render in full (then it's cached) instead of failing.
export const instant = false;

export async function generateStaticParams() {
  const slugs = (await visibleProducts()).map((p) => ({ slug: p.slug }));
  // Cache Components needs at least one; designs added later render on first visit.
  return slugs.length > 0 ? slugs : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/p/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};
  const title = product.name.replace(/\.$/, "");
  return {
    title,
    description: product.story,
    alternates: { canonical: `/p/${product.slug}` },
    openGraph: { title: `${title} — ${site.name}`, description: product.story },
  };
}

function toClient(p: Product): AddToBagProduct {
  return { id: p.id, name: p.name, sizes: p.sizes, purchasable: isPurchasable(p) };
}

async function AddToBagWithStock({ product }: { product: Product }) {
  const stock = await getStockMap();
  const availability = stock
    ? (Object.fromEntries(product.sizes.map((s) => [s, stock.get(skuFor(product.id, s))?.available ?? 0])) as Partial<
        Record<Size, number>
      >)
    : null;
  return <AddToBag product={toClient(product)} availability={availability} />;
}

export default async function ProductPage({ params }: PageProps<"/p/[slug]">) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const comingSoon = storeMode() === "coming_soon";
  const collectionTitle = collections[product.collection]?.title ?? "Shop";
  const groupWa = whatsappLink(
    `Hi! I'd like a group order of ${product.code} ${product.name.replace(/\.$/, "")} (${site.groupOrderMin}+ tees).`,
  );
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? `https://${site.domain}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name.replace(/\.$/, ""),
    sku: product.code,
    description: product.story,
    brand: { "@type": "Brand", name: site.name },
    image: product.images.map((i) => new URL(i.src, siteUrl).toString()),
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: (product.pricePaise / 100).toFixed(2),
      availability:
        product.status === "sold_out"
          ? "https://schema.org/SoldOut"
          : product.status === "preorder"
            ? "https://schema.org/PreOrder"
            : "https://schema.org/InStock",
      url: new URL(`/p/${product.slug}`, siteUrl).toString(),
    },
  };

  return (
    <>
      <SubHeader back={{ href: "/" }} title={collectionTitle} right={<span>{product.code}</span>} />
      <div className="grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ProductGallery images={product.images} />

        <div className="border-line px-5 py-8 lg:border-l lg:px-10 lg:py-10">
          <p className="text-[11px] tracking-wide text-muted">{product.code}</p>
          <h1 className="mt-2 text-[20px] font-bold uppercase leading-tight tracking-wide">{product.name}</h1>
          {product.nameNative && (
            <p lang="te" className="mt-1 font-telugu text-[18px] font-medium">
              {product.nameNative}
            </p>
          )}
          <p className="mt-4 text-[15px]">
            <Price product={product} />
          </p>
          {product.status === "preorder" && product.shipsBy && (
            <p className="mt-1 text-[12px] text-muted">Pre-order · ships by {product.shipsBy}</p>
          )}

          <div className="mt-8">
            {comingSoon ? (
              <div className="grid gap-4">
                <p className="text-[13px]">This design launches soon. Get notified when the drop opens.</p>
                <WaitlistForm productInterest={product.code} />
              </div>
            ) : (
              <Suspense fallback={<AddToBag product={toClient(product)} availability={null} loading />}>
                <AddToBagWithStock product={product} />
              </Suspense>
            )}
          </div>

          <details className="mt-6 border-y border-line py-3">
            <summary className="label cursor-pointer">Size guide</summary>
            <div className="pt-3">
              <SizeChart />
            </div>
          </details>

          <div className="mt-8 grid gap-5 text-[13px]">
            <div>
              <h2 className="label text-muted">The story</h2>
              <p className="mt-1 max-w-[52ch]">{product.story}</p>
            </div>
            <div>
              <h2 className="label text-muted">Fabric</h2>
              <p className="mt-1">{product.fabric}</p>
            </div>
            <div>
              <h2 className="label text-muted">Care</h2>
              <p className="mt-1">Wash inside out, cold water. No tumble dry. Don&apos;t iron on the print.</p>
            </div>
            {groupWa && (
              <p className="border-t border-line pt-5">
                Ordering for a church or group ({site.groupOrderMin}+)?{" "}
                <a href={groupWa} className="font-semibold underline underline-offset-4" target="_blank" rel="noopener noreferrer">
                  WhatsApp us for group pricing
                </a>
              </p>
            )}
          </div>
        </div>
      </div>
      <script
        type="application/ld+json"
        // JSON-LD from our own catalog; `<` is escaped so text typed in the admin can't close the tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
