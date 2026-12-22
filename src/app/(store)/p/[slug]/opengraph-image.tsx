import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/config/site";
import { getProductBySlug, visibleProducts } from "@/data/products";
import { formatINR } from "@/lib/money";

export const alt = `${site.name} tee`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return visibleProducts().map((p) => ({ slug: p.slug }));
}

/** WhatsApp / Instagram link preview: product on the site grey with code, name and price. */
export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  const img = product?.images[0];
  let dataUri: string | null = null;
  if (img?.src.startsWith("/")) {
    const file = await readFile(join(process.cwd(), "public", img.src));
    const mime = img.src.endsWith(".svg") ? "image/svg+xml" : img.src.endsWith(".png") ? "image/png" : "image/webp";
    dataUri = `data:${mime};base64,${file.toString("base64")}`;
  }

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#e4e4e4", color: "#111", padding: 56 }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ fontSize: 26, letterSpacing: 2 }}>{product?.code ?? ""}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 64, fontWeight: 700, textTransform: "uppercase", lineHeight: 1.05 }}>
              {product?.name ?? site.name}
            </div>
            <div style={{ fontSize: 32, marginTop: 20, color: "#5c5c5c" }}>
              {product ? formatINR(product.pricePaise) : ""}
            </div>
            <div style={{ fontSize: 26, marginTop: 36, fontWeight: 700, letterSpacing: 3 }}>{site.name.toUpperCase()}</div>
          </div>
        </div>
        {dataUri && (
          <img src={dataUri} alt="" width={470} height={526} style={{ objectFit: "contain", alignSelf: "flex-end" }} />
        )}
      </div>
    ),
    size,
  );
}
