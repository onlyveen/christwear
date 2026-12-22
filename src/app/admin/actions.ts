"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import { ADMIN_COOKIE, isLoginBlocked, recordLoginAttempt, signSession, verifyPassword } from "@/lib/admin-auth";
import { requireAdmin } from "@/lib/admin-session";
import { getDb } from "@/lib/db/client";
import { env, need } from "@/lib/env";
import { setOnHand } from "@/lib/inventory";
import { notifyShipped } from "@/lib/notify";
import { applyAdminAction, TransitionError } from "@/lib/orders";
import { clientIp, hashIp } from "@/lib/security";

export type ActionState = { error?: string; ok?: string };

export async function login(_: ActionState, formData: FormData): Promise<ActionState> {
  const password = String(formData.get("password") ?? "");
  const e = env();
  const db = getDb();
  const ipHash = hashIp(clientIp(await headers()), e.SESSION_SECRET);

  if (await isLoginBlocked(db, ipHash)) return { error: "Too many attempts. Try again in 15 minutes." };
  const ok = password.length > 0 && password.length <= 200 && (await verifyPassword(password, need("ADMIN_PASSWORD_HASH")));
  await recordLoginAttempt(db, ipHash, ok);
  if (!ok) return { error: "Wrong password." };

  const { token, expires } = signSession(e.SESSION_SECRET);
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/admin/login");
}

const orderActionSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(["pack", "ship", "deliver", "refund", "cancel"]),
  trackingUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => v || null)
    .refine((v) => v === null || /^https:\/\/[^\s]+$/.test(v), "Tracking link must start with https://"),
});

export async function orderAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = orderActionSchema.safeParse({
    id: formData.get("id"),
    action: formData.get("action"),
    trackingUrl: formData.get("trackingUrl") ?? undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid request" };
  try {
    const updated = await applyAdminAction(getDb(), parsed.data.id, parsed.data.action, {
      trackingUrl: parsed.data.trackingUrl,
    });
    if (parsed.data.action === "ship") notifyShipped(updated.id);
    refresh();
    return { ok: `Order marked ${updated.status}.` };
  } catch (err) {
    if (err instanceof TransitionError) return { error: err.message };
    console.error("[admin] order action failed:", (err as Error).message);
    return { error: "Couldn't update the order." };
  }
}

const stockSchema = z.object({
  sku: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*-(S|M|L|XL|XXL)$/),
  onHand: z.coerce.number().int().min(0).max(100_000),
});

export async function updateStock(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = stockSchema.safeParse({ sku: formData.get("sku"), onHand: formData.get("onHand") });
  if (!parsed.success) return { error: "Stock must be a whole number, 0 or more." };
  try {
    await setOnHand(getDb(), parsed.data.sku, parsed.data.onHand);
    refresh();
    return { ok: `${parsed.data.sku} set to ${parsed.data.onHand}.` };
  } catch (err) {
    return { error: (err as Error).message };
  }
}
