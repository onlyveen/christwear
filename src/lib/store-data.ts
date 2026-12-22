import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { getDb } from "./db/client";
import { getAvailability, type Availability } from "./inventory";

/**
 * Live stock for the storefront, once per request. Returns null if the
 * database isn't reachable so pages still render (without stock badges).
 */
export const getStockMap = cache(async (): Promise<Map<string, Availability> | null> => {
  await connection();
  try {
    return await getAvailability(getDb());
  } catch (err) {
    console.error("[stock] unavailable:", (err as Error).message);
    return null;
  }
});
