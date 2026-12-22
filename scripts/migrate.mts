// Apply SQL migrations in ./drizzle using the OWNER role (MIGRATION_DATABASE_URL).
// The app itself connects with a least-privilege role (DATABASE_URL). See README.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

const url = process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) throw new Error("Set MIGRATION_DATABASE_URL (owner role) or DATABASE_URL");
const ssl = process.env.DATABASE_SSL === "disable" ? false : { rejectUnauthorized: true };
const u = new URL(url);
u.searchParams.delete("sslmode");

const pool = new Pool({ connectionString: u.toString(), ssl, max: 1 });
await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
await pool.end();
console.log("Migrations applied.");
