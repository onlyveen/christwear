// Create inventory rows for every product size that doesn't exist yet (never overwrites stock).
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { pgConfig } from "../src/lib/db/pg-config";
import * as schema from "../src/lib/db/schema";
import type { Db } from "../src/lib/db/types";
import { seedInventory } from "../src/lib/seed";

const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("Set DATABASE_URL");
const ssl = process.env.DATABASE_SSL === "disable" ? "disable" : "require";

const pool = new Pool({ ...pgConfig(url, ssl), max: 1 });
const added = await seedInventory(drizzle(pool, { schema }) as unknown as Db);
await pool.end();
console.log(`Designs added: ${added.products}; stock rows added: ${added.skus}`);
