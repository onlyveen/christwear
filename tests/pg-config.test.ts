import { describe, expect, it } from "vitest";
import { pgConfig } from "@/lib/db/pg-config";

describe("pgConfig", () => {
  it("turns libpq URL params into explicit TLS and channel-binding options", () => {
    const c = pgConfig("postgresql://u:p@host.example/db?channel_binding=require&sslmode=require");
    expect(c.connectionString).toBe("postgresql://u:p@host.example/db");
    expect(c.ssl).toEqual({ rejectUnauthorized: true });
    expect(c.enableChannelBinding).toBe(true);
  });

  it("verifies certificates even when the URL says only sslmode=require", () => {
    const c = pgConfig("postgresql://u:p@host.example/db?sslmode=require");
    expect(c.ssl).toEqual({ rejectUnauthorized: true });
    expect(c.enableChannelBinding).toBe(false);
  });

  it("allows plain connections only when explicitly disabled (local dev)", () => {
    const c = pgConfig("postgresql://postgres@127.0.0.1:5433/postgres", "disable");
    expect(c.ssl).toBe(false);
    expect(c.enableChannelBinding).toBe(false);
  });
});
