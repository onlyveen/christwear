import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, count, eq, gt, max } from "drizzle-orm";
import { loginAttempts } from "./db/schema";
import type { Db } from "./db/types";
import { hmacHex, safeEqual } from "./security";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, keylen: number, opts: object) => Promise<Buffer>;

export const ADMIN_COOKIE = "cw_admin";
export const SESSION_HOURS = 12;
const MAX_FAILS = 5;
const FAIL_WINDOW_MS = 15 * 60_000;

// scrypt:N:r:p:salt:hash (base64url). ":" not "$", because .env loaders expand "$".
// N=2^15 keeps login ~100ms.
const N = 32768, R = 8, P = 1, KEYLEN = 64;

export async function hashPassword(password: string): Promise<string> {
  if (password.length < 12) throw new Error("Use at least 12 characters");
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, KEYLEN, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 });
  return ["scrypt", N, R, P, salt.toString("base64url"), hash.toString("base64url")].join(":");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(":");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, saltB64, hashB64] = parts;
  const expected = Buffer.from(hashB64!, "base64url");
  const actual = await scrypt(password, Buffer.from(saltB64!, "base64url"), expected.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
    maxmem: 64 * 1024 * 1024,
  });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Session token: "<expiryMs>.<hmac>". Stateless, signed with SESSION_SECRET. */
export function signSession(secret: string, now: Date = new Date()): { token: string; expires: Date } {
  const expires = new Date(now.getTime() + SESSION_HOURS * 3600_000);
  const payload = `admin.${expires.getTime()}`;
  return { token: `${payload}.${hmacHex(secret, payload)}`, expires };
}

export function verifySession(token: string | undefined, secret: string, now: Date = new Date()): boolean {
  if (!token) return false;
  const m = /^admin\.(\d{10,16})\.([a-f0-9]{64})$/.exec(token);
  if (!m) return false;
  const payload = `admin.${m[1]}`;
  if (!safeEqual(hmacHex(secret, payload), m[2]!)) return false;
  return Number(m[1]) > now.getTime();
}

/** Blocked after MAX_FAILS failures within the window, counting only failures since the last successful login. */
export async function isLoginBlocked(db: Db, ipHash: string, now: Date = new Date()): Promise<boolean> {
  const windowStart = new Date(now.getTime() - FAIL_WINDOW_MS);
  const [last] = await db
    .select({ at: max(loginAttempts.attemptedAt) })
    .from(loginAttempts)
    .where(and(eq(loginAttempts.ipHash, ipHash), eq(loginAttempts.success, true), gt(loginAttempts.attemptedAt, windowStart)));
  const since = last?.at && last.at > windowStart ? last.at : windowStart;
  const [{ n }] = await db
    .select({ n: count() })
    .from(loginAttempts)
    .where(and(eq(loginAttempts.ipHash, ipHash), eq(loginAttempts.success, false), gt(loginAttempts.attemptedAt, since)));
  return Number(n) >= MAX_FAILS;
}

export async function recordLoginAttempt(db: Db, ipHash: string, success: boolean, now: Date = new Date()) {
  await db.insert(loginAttempts).values({ ipHash, success, attemptedAt: now });
}
