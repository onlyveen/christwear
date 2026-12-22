import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/config/site";
import { getProductBySlug, visibleProducts } from "@/lib/catalog";
import { getDb } from "@/lib/db/client";
import { getImage } from "@/lib/products-db";
import { formatINR } from "@/lib/money";

export const alt = `${site.name} tee`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export async function generateStaticParams() {
  const slugs = (await visibleProducts()).map((p) => ({ slug: p.slug }));
  return slugs.length > 0 ? slugs : [{ slug: "none" }];
}

async function imageDataUri(src: string): Promise<string | null> {
  if (src.startsWith("/img/")) {
    // Uploaded photo. The preview renderer reads JPEG and PNG only.
    const img = await getImage(getDb(), src.slice(5));
    if (!img || img.contentType === "image/webp") return null;
    return `data:${img.contentType};base64,${Buffer.from(img.data).toString("base64")}`;
  }
  if (!src.startsWith("/products/")) return null;
  const file = await readFile(join(process.cwd(), "public", src));
  const mime = src.endsWith(".svg") ? "image/svg+xml" : src.endsWith(".png") ? "image/png" : "image/jpeg";
  return `data:${mime};base64,${file.toString("base64")}`;
}

/** Inter for the preview. The rupee sign is in the latin-ext file, so both are needed. */
async function interFonts() {
  const dir = join(process.cwd(), "src/assets/fonts");
  const [latin400, latin700, ext400, ext700] = await Promise.all([
    readFile(join(dir, "inter-latin-400-normal.woff")),
    readFile(join(dir, "inter-latin-700-normal.woff")),
    readFile(join(dir, "inter-latin-ext-400-normal.woff")),
    readFile(join(dir, "inter-latin-ext-700-normal.woff")),
  ]);
  return [
    { name: "Inter", data: latin400, weight: 400 as const },
    { name: "Inter", data: latin700, weight: 700 as const },
    { name: "Inter Ext", data: ext400, weight: 400 as const },
    { name: "Inter Ext", data: ext700, weight: 700 as const },
  ];
}

/** WhatsApp / Instagram link preview: product on the site grey with code, name and price. */
export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  const img = product?.images[0];
  const dataUri = img ? await imageDataUri(img.src) : null;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#e4e4e4", color: "#111", padding: 56, fontFamily: "Inter, Inter Ext" }}>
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
    { ...size, fonts: await interFonts() },
  );
}
