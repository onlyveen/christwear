// Runs before `next build` (see package.json "build").
// On Vercel *production* builds only: apply migrations and create stock rows
// for new products, using the unpooled connection (DDL shouldn't go through
// a pooler). Preview builds and local builds skip this, so a pull request can
// never change the production schema.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { pgConfig } from "../src/lib/db/pg-config";
import * as schema from "../src/lib/db/schema";
import type { Db } from "../src/lib/db/types";
import { seedInventory } from "../src/lib/seed";

if (process.env.VERCEL_ENV !== "production") {
  console.log(`[predeploy] skipped (VERCEL_ENV=${process.env.VERCEL_ENV ?? "unset"})`);
  process.exit(0);
}

const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) {
  // Fail the deploy rather than ship a site whose tables don't exist.
  console.error("[predeploy] No database URL. Connect Neon to this project (DATABASE_URL_UNPOOLED).");
  process.exit(1);
}

const pool = new Pool({ ...pgConfig(url, "require"), max: 1, connectionTimeoutMillis: 20_000 });
try {
  await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
  const added = await seedInventory(drizzle(pool, { schema }) as unknown as Db);
  console.log(`[predeploy] migrations applied; designs added: ${added.products}; new stock rows: ${added.skus}`);
} finally {
  await pool.end();
}
