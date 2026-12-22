// Create inventory rows for every product size that doesn't exist yet (never overwrites stock).
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/lib/db/schema";
import type { Db } from "../src/lib/db/types";
import { seedInventory } from "../src/lib/seed";

const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) throw new Error("Set DATABASE_URL");
const ssl = process.env.DATABASE_SSL === "disable" ? false : { rejectUnauthorized: true };
const u = new URL(url);
u.searchParams.delete("sslmode");

const pool = new Pool({ connectionString: u.toString(), ssl, max: 1 });
const added = await seedInventory(drizzle(pool, { schema }) as unknown as Db);
await pool.end();
console.log(`Inventory rows added: ${added}`);
