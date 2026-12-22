import { connection } from "next/server";
import { getDb } from "@/lib/db/client";
import { getImage } from "@/lib/products-db";

/** Product photos uploaded in the admin. Ids are random and never reused, so responses cache for a year. */
export async function GET(_req: Request, ctx: RouteContext<"/img/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const img = await getImage(getDb(), id);
  if (!img) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const body = new Uint8Array(img.data);
  return new Response(body, {
    headers: {
      "Content-Type": img.contentType,
      "Content-Length": String(body.byteLength),
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      // Only JPEG/PNG/WebP are ever stored (checked by their bytes), and browsers must not guess otherwise.
      "X-Content-Type-Options": "nosniff",
    },
  });
}
