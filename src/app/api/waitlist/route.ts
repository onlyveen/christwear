import { and, count, eq, gt } from "drizzle-orm";
import { assertSameOrigin, BadRequest, json, readJson } from "@/lib/api";
import { getDb } from "@/lib/db/client";
import { waitlist } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { clientIp, hashIp } from "@/lib/security";
import { waitlistSchema } from "@/lib/validation";

const MAX_PER_HOUR = 10;

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = await readJson(req, waitlistSchema);
    // Bots that fill the honeypot get a normal-looking reply and nothing is stored.
    if (body.website) return json({ ok: true });

    const db = getDb();
    const ipHash = hashIp(clientIp(req.headers), env().SESSION_SECRET);
    const [{ n }] = await db
      .select({ n: count() })
      .from(waitlist)
      .where(and(eq(waitlist.ipHash, ipHash), gt(waitlist.createdAt, new Date(Date.now() - 3600_000))));
    if (Number(n) >= MAX_PER_HOUR) return json({ error: "Too many sign-ups. Please try later." }, 429);

    await db
      .insert(waitlist)
      .values({ email: body.email, phone: body.phone ?? null, productInterest: body.productInterest ?? null, ipHash })
      .onConflictDoNothing();
    // Same reply whether or not the email was already on the list (no enumeration).
    return json({ ok: true });
  } catch (err) {
    if (err instanceof BadRequest) return json({ error: err.fields?.email ? "Enter a valid email." : err.message }, err.status);
    console.error("[waitlist] unexpected:", (err as Error).message);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}
