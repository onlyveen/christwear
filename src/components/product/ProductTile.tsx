import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { isSvg, skuFor, type Product } from "@/data/products";
import { formatINR } from "@/lib/money";
import { getStockMap } from "@/lib/store-data";

/** Price with the original struck through after it (product page). */
export function Price({ product, className = "" }: { product: Product; className?: string }) {
  return (
    <span className={className}>
      {formatINR(product.pricePaise)}
      {product.compareAtPaise && product.compareAtPaise > product.pricePaise && (
        <>
          {" "}
          <s className="opacity-70" aria-label={`was ${formatINR(product.compareAtPaise)}`}>
            {formatINR(product.compareAtPaise)}
          </s>
        </>
      )}
    </span>
  );
}

function staticStatus(product: Product) {
  if (product.status === "sold_out") return "Sold out";
  if (product.status === "preorder") return product.shipsBy ? `Pre-order · ships by ${product.shipsBy}` : "Pre-order";
  return "In stock";
}

async function LiveStatus({ product }: { product: Product }) {
  const stock = await getStockMap();
  const base = staticStatus(product);
  if (!stock || product.status === "sold_out") return <>{base}</>;
  const left = product.sizes.reduce((n, s) => n + (stock.get(skuFor(product.id, s))?.available ?? 0), 0);
  if (left === 0) return <>Sold out</>;
  if (left <= 10) return <>Only {left} left · {base}</>;
  return <>{base}</>;
}

/**
 * Shop card: the photo full width on top, then name, status and price on
 * white. Type scales with the card's own width (cqw), so it reads the same in
 * one, two or three columns.
 */
export function ProductTile({ product, priority = false, comingSoon = false }: { product: Product; priority?: boolean; comingSoon?: boolean }) {
  const [front, back] = product.images;
  const hasDeal = product.compareAtPaise !== undefined && product.compareAtPaise > product.pricePaise;
  return (
    <Link
      href={`/p/${product.slug}`}
      className="group flex flex-col border border-line bg-white font-card text-ink [container-type:inline-size]"
    >
      <div className="relative aspect-[1400/1532] overflow-hidden bg-page">
        {front && (
          <Image
            src={front.src}
            alt={front.alt}
            fill
            priority={priority}
            unoptimized={isSvg(front.src)}
            sizes="(min-width:1280px) 22vw, (min-width:1024px) 30vw, (min-width:640px) 45vw, 92vw"
            className={`object-cover transition-opacity duration-300 ${back ? "group-hover:opacity-0" : ""}`}
          />
        )}
        {back && (
          <Image
            src={back.src}
            alt=""
            fill
            unoptimized={isSvg(back.src)}
            sizes="(min-width:1280px) 22vw, (min-width:1024px) 30vw, (min-width:640px) 45vw, 92vw"
            className="object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col px-[8.5cqw] pb-[8cqw] pt-[7cqw]">
        <h2 className="text-[clamp(22px,8cqw,48px)] font-semibold leading-[1.12] tracking-[-0.01em] group-hover:underline group-hover:decoration-2 group-hover:underline-offset-[0.15em]">
          {product.name}
        </h2>
        {product.nameNative && (
          <p lang="te" className="mt-[1cqw] font-telugu text-[clamp(14px,4.5cqw,24px)] font-medium">
            {product.nameNative}
          </p>
        )}
        <p className="mt-[2.5cqw] text-[clamp(14px,4cqw,22px)]">
          {comingSoon ? (
            "Launching soon"
          ) : (
            <Suspense fallback={staticStatus(product)}>
              <LiveStatus product={product} />
            </Suspense>
          )}
        </p>
        <p className="mt-auto flex flex-wrap items-baseline gap-x-[2.5cqw] pt-[6cqw]">
          {hasDeal && (
            <s className="text-[clamp(17px,6.2cqw,34px)] text-[#767676]">
              <span className="sr-only">was </span>
              {formatINR(product.compareAtPaise!)}
            </s>
          )}
          <span className="text-[clamp(30px,11.5cqw,64px)] leading-none">
            {hasDeal && <span className="sr-only">now </span>}
            {formatINR(product.pricePaise)}
          </span>
        </p>
      </div>
    </Link>
  );
}

/** A card-shaped note at the end of the list. */
export function FillerTile({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex min-h-56 flex-col justify-end border border-line p-6 font-card lg:p-9 ${className}`}>
      {children}
    </div>
  );
}
