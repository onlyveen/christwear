// Apply SQL migrations in ./drizzle using the OWNER role (MIGRATION_DATABASE_URL).
// The app itself can connect with a least-privilege role (DATABASE_URL). See README.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { pgConfig } from "../src/lib/db/pg-config";

const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("Set MIGRATION_DATABASE_URL (owner role) or DATABASE_URL");
const ssl = process.env.DATABASE_SSL === "disable" ? "disable" : "require";

const pool = new Pool({ ...pgConfig(url, ssl), max: 1 });
await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
await pool.end();
console.log("Migrations applied.");
