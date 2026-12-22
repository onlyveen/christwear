import { connection } from "next/server";
import { json } from "@/lib/api";
import { getDb } from "@/lib/db/client";
import { env } from "@/lib/env";
import { cancelStaleOrders } from "@/lib/orders";
import { deleteOrphanImages } from "@/lib/products-db";
import { safeEqual } from "@/lib/security";

/** Vercel Cron (see vercel.json). Vercel sends `Authorization: Bearer $CRON_SECRET`. */
export async function GET(req: Request) {
  await connection(); // always run at request time, never at build
  const secret = env().CRON_SECRET;
  const auth = req.headers.get("authorization") ?? "";
  if (!secret || !safeEqual(auth, `Bearer ${secret}`)) return json({ error: "Unauthorized" }, 401);
  const db = getDb();
  const cancelled = await cancelStaleOrders(db);
  const photosRemoved = await deleteOrphanImages(db);
  return json({ ok: true, cancelled, photosRemoved });
}
