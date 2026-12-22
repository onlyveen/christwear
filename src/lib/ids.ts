import { randomInt } from "node:crypto";
import { randomToken } from "./security";

/** Unguessable id used in the public order URL. */
export function newPublicId(): string {
  return randomToken(24);
}

// No 0/O/1/I/L so numbers are easy to read over the phone.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** Human-friendly order number, e.g. CW-261222-7KQ4 (date in IST). */
export function newOrderNumber(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  let suffix = "";
  for (let i = 0; i < 4; i++) suffix += ALPHABET[randomInt(ALPHABET.length)];
  return `CW-${get("year")}${get("month")}${get("day")}-${suffix}`;
}
