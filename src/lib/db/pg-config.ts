import type { PoolConfig } from "pg";

/**
 * Build node-postgres settings from a connection URL.
 * - TLS with certificate verification unless sslMode is "disable" (local only).
 * - `sslmode` / `channel_binding` URL params are translated into explicit
 *   options, so libpq-style URLs (e.g. Neon's) behave as intended.
 */
export function pgConfig(connectionUrl: string, sslMode: "require" | "disable" = "require"): PoolConfig {
  const url = new URL(connectionUrl);
  const channelBinding = url.searchParams.get("channel_binding");
  url.searchParams.delete("sslmode");
  url.searchParams.delete("channel_binding");
  return {
    connectionString: url.toString(),
    ssl: sslMode === "disable" ? false : { rejectUnauthorized: true },
    // SCRAM-SHA-256-PLUS: ties the login to this TLS session.
    enableChannelBinding: sslMode !== "disable" && channelBinding === "require",
  };
}
