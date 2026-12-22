import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { visibleProducts } from "@/lib/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? `https://${site.domain}`;
  const pages = ["", "/about", "/size-guide", "/contact", "/shipping", "/refunds", "/terms", "/privacy"];
  return [
    ...pages.map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.4 })),
    ...(await visibleProducts()).map((p) => ({ url: `${base}/p/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
