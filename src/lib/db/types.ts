import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "./schema";

/**
 * Driver-agnostic database handle. Production uses node-postgres (Neon/any
 * Postgres over TLS); tests use PGlite. Domain functions take a `Db` so they
 * can be tested without a server.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = PgDatabase<PgQueryResultHKT, typeof schema, any>;

export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
