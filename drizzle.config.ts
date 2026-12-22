import { defineConfig } from "drizzle-kit";

// `npm run db:generate` creates SQL migrations from the schema (no DB needed).
// `npm run db:migrate` applies them using MIGRATION_DATABASE_URL (owner role).
export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  strict: true,
  verbose: true,
});
