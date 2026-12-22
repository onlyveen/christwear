import Link from "next/link";
import { collections } from "@/data/products";
import { visibleProducts } from "@/lib/catalog";
import { instagramLink, site, storeMode, whatsappLink } from "@/config/site";
import { FillerTile, ProductTile } from "@/components/product/ProductTile";
import { SubHeader } from "@/components/shell/Shell";
import { WaitlistForm } from "@/components/WaitlistForm";

export default async function HomePage() {
  const products = await visibleProducts();
  const comingSoon = storeMode() === "coming_soon";
  const title = collections[products[0]?.collection ?? ""]?.title ?? "Shop";
  const groupWa = whatsappLink(`Hi! I'd like to place a group order (${site.groupOrderMin}+ tees).`);

  return (
    <>
      <SubHeader title={comingSoon ? "Launching soon" : title} right={<span>{products.length} designs</span>} />

      {comingSoon && (
        <section className="grid gap-8 border-b border-line px-5 py-12 lg:grid-cols-[1fr_minmax(0,420px)] lg:px-10 lg:py-16">
          <div>
            <p className="label text-muted">Faith tees · Made to order</p>
            <h2 className="wordmark mt-3 max-w-[16ch] text-5xl leading-[0.95] lg:text-7xl">{site.tagline}.</h2>
            <p className="mt-5 max-w-[48ch] text-[15px]">
              Scripture and faith on soft cotton tees, made to be worn every day. The first drop is almost ready. Join
              the list to get first access and the launch price.
            </p>
          </div>
          <WaitlistForm />
        </section>
      )}

      <section aria-label="Products" className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:gap-5 sm:p-5 lg:grid-cols-3 lg:gap-6 lg:p-10 xl:grid-cols-4">
        {products.map((p, i) => (
          <ProductTile key={p.id} product={p} priority={i < 4} comingSoon={comingSoon} />
        ))}
        {/* Only where it fills a gap in the last row; never alone on a row (except on phones, as an end note). */}
        <FillerTile
          className={[
            products.length % 2 ? "sm:flex" : "sm:hidden",
            products.length % 3 ? "lg:flex" : "lg:hidden",
            products.length % 4 ? "xl:flex" : "xl:hidden",
          ].join(" ")}
        >
          <p className="text-[13px] text-muted">Next drop</p>
          <p className="mt-2 max-w-[18ch] text-[22px] font-semibold leading-tight">New designs every month.</p>
          <p className="mt-4 text-[13px]">
            <a href={instagramLink()} className="underline underline-offset-4" target="_blank" rel="noopener noreferrer">
              Follow on Instagram
            </a>
            {groupWa && (
              <>
                {" · "}
                <a href={groupWa} className="underline underline-offset-4" target="_blank" rel="noopener noreferrer">
                  Group orders
                </a>
              </>
            )}
          </p>
        </FillerTile>
      </section>

      {!comingSoon && (
        <section className="grid gap-6 px-5 py-12 md:grid-cols-3 lg:px-10">
          <div>
            <p className="label text-muted">Made to order</p>
            <p className="mt-2 max-w-[36ch]">Pre-orders are printed in small batches, so nothing goes to waste.</p>
          </div>
          <div>
            <p className="label text-muted">Fit</p>
            <p className="mt-2 max-w-[36ch]">
              Regular fit, 200 GSM cotton. Check the <Link href="/size-guide" className="underline underline-offset-4">size guide</Link> before you order.
            </p>
          </div>
          <div>
            <p className="label text-muted">Exchanges</p>
            <p className="mt-2 max-w-[36ch]">
              Wrong size? One free exchange within 7 days. <Link href="/refunds" className="underline underline-offset-4">Details</Link>.
            </p>
          </div>
        </section>
      )}
    </>
  );
}
