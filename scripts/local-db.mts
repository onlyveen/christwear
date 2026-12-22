// Local Postgres for trying the store without Neon: an embedded PGlite database
// served over the Postgres protocol. Data is kept in ./.local-db.
//   npm run db:local
//   then in .env.local: DATABASE_URL=postgresql://postgres@127.0.0.1:5433/postgres
//                       DATABASE_SSL=disable  DATABASE_POOL_MAX=1
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../src/lib/db/schema";
import type { Db } from "../src/lib/db/types";
import { seedInventory } from "../src/lib/seed";

const port = Number(process.env.LOCAL_DB_PORT ?? 5433);
const pg = new PGlite(process.env.LOCAL_DB_DIR ?? ".local-db");
const db = drizzle(pg, { schema });
await migrate(db, { migrationsFolder: "./drizzle" });
const added = await seedInventory(db as unknown as Db);

const server = new PGLiteSocketServer({ db: pg, port, host: "127.0.0.1", maxConnections: 1 });
await server.start();
console.log(`Local Postgres ready on postgresql://postgres@127.0.0.1:${port}/postgres (added ${added.products} designs, ${added.skus} SKUs)`);
console.log("Use DATABASE_SSL=disable and DATABASE_POOL_MAX=1. Ctrl+C to stop.");

const stop = async () => {
  await server.stop();
  await pg.close();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
