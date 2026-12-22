import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { skuFor, type Product } from "@/data/products";
import { formatINR } from "@/lib/money";
import { getStockMap } from "@/lib/store-data";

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

function staticTag(product: Product) {
  if (product.status === "sold_out") return "Sold out";
  if (product.status === "preorder") return product.shipsBy ? `Pre-order · ships by ${product.shipsBy}` : "Pre-order";
  return null;
}

async function LiveTag({ product }: { product: Product }) {
  const stock = await getStockMap();
  const base = staticTag(product);
  if (!stock || product.status === "sold_out") return base ? <>{base}</> : null;
  const left = product.sizes.reduce((n, s) => n + (stock.get(skuFor(product.id, s))?.available ?? 0), 0);
  if (left === 0) return <>Sold out</>;
  if (left <= 10) return <>Only {left} left{base ? ` · ${base}` : ""}</>;
  return base ? <>{base}</> : null;
}

export function ProductTile({ product, priority = false, comingSoon = false }: { product: Product; priority?: boolean; comingSoon?: boolean }) {
  const [front, back] = product.images;
  const inner = (
    <>
      <span className="absolute left-5 top-5 z-10 text-[11px] tracking-wide text-ink">{product.code}</span>
      <div className="absolute bottom-5 left-5 z-10 max-w-[44%]">
        <h2 className="text-[12px] font-bold uppercase leading-[1.35] tracking-wide">{product.name}</h2>
        {product.nameNative && (
          <p lang="te" className="mt-1 font-telugu text-[13px] font-medium">
            {product.nameNative}
          </p>
        )}
        <p className="mt-3 text-[11px] text-muted">
          <Price product={product} />
        </p>
        <p className="mt-1 text-[11px] text-muted">
          {comingSoon ? (
            "Launching soon"
          ) : (
            <Suspense fallback={staticTag(product)}>
              <LiveTag product={product} />
            </Suspense>
          )}
        </p>
      </div>
      {front && (
        <div className="absolute bottom-0 right-[4%] top-[6%] w-[58%]">
          <Image
            src={front.src}
            alt={front.alt}
            fill
            priority={priority}
            unoptimized={front.src.endsWith(".svg")}
            sizes="(min-width:1024px) 20vw, (min-width:640px) 30vw, 60vw"
            className={`object-contain object-bottom transition-opacity duration-300 ${back ? "group-hover:opacity-0" : ""}`}
          />
          {back && (
            <Image
              src={back.src}
              alt=""
              fill
              unoptimized={back.src.endsWith(".svg")}
              sizes="(min-width:1024px) 20vw, (min-width:640px) 30vw, 60vw"
              className="object-contain object-bottom opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
          )}
        </div>
      )}
    </>
  );

  const cls = "group relative block aspect-[5/4] overflow-hidden border-b border-r border-line max-sm:aspect-[6/5]";
  if (comingSoon) return <div className={cls}>{inner}</div>;
  return (
    <Link href={`/p/${product.slug}`} className={cls}>
      {inner}
    </Link>
  );
}

export function FillerTile({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex aspect-[5/4] flex-col justify-end border-b border-r border-line p-5 max-sm:aspect-auto max-sm:min-h-40">
      {children}
    </div>
  );
}
