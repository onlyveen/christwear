import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/lib/env";
import * as schema from "./schema";
import type { Db } from "./types";

const globalForDb = globalThis as unknown as { __cwPool?: Pool; __cwDb?: Db };

/**
 * One small pool per server instance. Use the provider's *pooled* connection
 * string in production (e.g. Neon's "-pooler" host). TLS with certificate
 * verification is on unless DATABASE_SSL=disable (local development only).
 */
export function getDb(): Db {
  if (globalForDb.__cwDb) return globalForDb.__cwDb;
  const { DATABASE_URL, DATABASE_SSL, DATABASE_POOL_MAX } = env();

  const url = new URL(DATABASE_URL);
  // Let our explicit `ssl` option decide; strip sslmode so pg doesn't override it.
  url.searchParams.delete("sslmode");

  const pool = new Pool({
    connectionString: url.toString(),
    ssl: DATABASE_SSL === "disable" ? false : { rejectUnauthorized: true },
    max: DATABASE_POOL_MAX,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
    // Bound runaway queries.
    statement_timeout: 10_000,
    query_timeout: 15_000,
    application_name: "christwear-web",
  });
  pool.on("error", (err) => {
    console.error("[db] idle client error:", err.message);
  });

  const db = drizzle(pool, { schema }) as unknown as Db;
  globalForDb.__cwPool = pool;
  globalForDb.__cwDb = db;
  return db;
}
