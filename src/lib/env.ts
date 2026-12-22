import "server-only";
import { z } from "zod";

// Server-only environment. Validated lazily (on first use) so `next build`
// works without production secrets. Never import this from a client component.
// Forgiving about copy-paste: trims whitespace and one pair of wrapping quotes.
// Empty strings count as unset.
function clean(v: string | undefined): string | undefined {
  if (v === undefined) return undefined;
  let s = v.trim();
  if (s.length >= 2 && ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'")))) {
    s = s.slice(1, -1).trim();
  }
  return s === "" ? undefined : s;
}

const schema = z.object({
  DATABASE_URL: z.string().url(),
  // "disable" only for a local Postgres without TLS. Anything else enforces TLS.
  DATABASE_SSL: z.enum(["require", "disable"]).default("require"),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(20).default(5),
  SESSION_SECRET: z.string().min(32, "Use at least 32 random characters"),
  // Feature-specific: the storefront still renders without them; the feature
  // that needs one fails with a clear "not configured" error (see need()).
  RAZORPAY_KEY_ID: z.string().regex(/^rzp_(test|live)_/, "Expected a Razorpay key id").optional(),
  RAZORPAY_KEY_SECRET: z.string().min(10).optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().min(16).optional(),
  ADMIN_PASSWORD_HASH: z
    .string()
    .regex(
      /^scrypt:\d+:\d+:\d+:[A-Za-z0-9_-]{16,}:[A-Za-z0-9_-]{40,}$/,
      "Expected only the scrypt:… line from `npm run admin:hash` (about 126 characters, nothing before or after it)",
    )
    .optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  OWNER_EMAIL: z.string().email().optional(),
  CRON_SECRET: z.string().min(16).optional(),
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
});

export type ServerEnv = z.infer<typeof schema>;

let cached: ServerEnv | undefined;

export function env(): ServerEnv {
  if (cached) return cached;
  const raw = Object.fromEntries(Object.entries(process.env).map(([k, v]) => [k, clean(v)]));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    // Names and rule only — never print values. Lengths help spot a bad paste.
    const fields = parsed.error.issues
      .map((i) => {
        const key = i.path.join(".");
        const value = raw[key];
        const shape = value === undefined ? "not set" : `set, ${String(value).length} chars`;
        return `${key} (${shape}: ${i.message})`;
      })
      .join("; ");
    throw new Error(`Missing or invalid environment variables: ${fields}`);
  }
  cached = parsed.data;
  return cached;
}

/** A feature-specific variable that must be set for this code path. */
export function need<K extends keyof ServerEnv>(key: K): NonNullable<ServerEnv[K]> {
  const value = env()[key];
  if (value === undefined || value === null) throw new Error(`${String(key)} is not configured`);
  return value as NonNullable<ServerEnv[K]>;
}
