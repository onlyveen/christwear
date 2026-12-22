import { assertSameOrigin, BadRequest, json } from "@/lib/api";
import { isAdmin } from "@/lib/admin-session";
import { getDb } from "@/lib/db/client";
import { MAX_IMAGE_BYTES, ProductSaveError, storeImage } from "@/lib/products-db";

/** Admin photo upload. The browser shrinks the photo first; the body is the image bytes. */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    if (!(await isAdmin())) return json({ error: "Your session ended. Log in again." }, 401);
    const declared = Number(req.headers.get("content-length") ?? "0");
    if (declared > MAX_IMAGE_BYTES) return json({ error: "Photo is too large (4 MB at most)." }, 413);
    const data = new Uint8Array(await req.arrayBuffer());
    const { src } = await storeImage(getDb(), data);
    return json({ src }, 201);
  } catch (err) {
    if (err instanceof BadRequest) return json({ error: err.message }, err.status);
    if (err instanceof ProductSaveError) return json({ error: err.message }, 400);
    console.error("[admin/images]", err);
    return json({ error: "Upload failed. Try again." }, 500);
  }
}
