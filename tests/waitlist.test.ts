import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/types";
import { joinWaitlist, listWaitlist } from "@/lib/waitlist";
import { testDb } from "./helpers";

const entry = (email: string, phone: string | null = null, productInterest: string | null = null) => ({ email, phone, productInterest, ipHash: "x" });

describe("waitlist", () => {
  let db: Db;
  beforeEach(async () => {
    db = await testDb();
  });

  it("fills in a missing number on a repeat sign-up but never replaces one", async () => {
    await joinWaitlist(db, entry("a@example.com"));
    await joinWaitlist(db, entry("a@example.com", "+919876543210", "CW-003"));
    await joinWaitlist(db, entry("a@example.com", "+919999999999", "CW-001"));
    await joinWaitlist(db, entry("a@example.com"));
    const { rows, people, phones } = await listWaitlist(db);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ phone: "+919876543210", productInterest: "CW-003" });
    expect(rows[0].productName).toContain("Shepherd");
    expect([people, phones]).toEqual([1, 1]);
  });

  it("lists newest first and searches email and phone literally", async () => {
    await joinWaitlist(db, entry("first_one@example.com", "+919876543210"));
    await joinWaitlist(db, entry("second@example.com"));
    const emails = async (q?: string) => (await listWaitlist(db, q)).rows.map((r) => r.email);
    expect(await emails()).toEqual(["second@example.com", "first_one@example.com"]);
    expect(await emails("98765 43210")).toEqual(["first_one@example.com"]);
    expect(await emails("_")).toEqual(["first_one@example.com"]);
    expect(await emails("nobody")).toEqual([]);
  });
});
