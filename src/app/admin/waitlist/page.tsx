import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin-session";
import { getDb } from "@/lib/db/client";
import { listWaitlist, WAITLIST_PAGE_LIMIT } from "@/lib/waitlist";

export const metadata: Metadata = { title: "Waitlist" };
export const instant = false;

function fmtDate(d: Date) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(d);
}

async function Waitlist({ searchParams }: { searchParams: PageProps<"/admin/waitlist">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : "";
  const { rows, people, phones } = await listWaitlist(getDb(), q);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">Waitlist</h1>
          <p className="mt-1 text-[13px] text-muted">
            {people} {people === 1 ? "person" : "people"}, {phones} with a WhatsApp number
          </p>
        </div>
        <form className="flex flex-wrap items-center gap-2" role="search">
          <input name="q" defaultValue={q} placeholder="Email or phone" className="field w-56" aria-label="Search" />
          <button className="btn min-h-0 py-2" type="submit">
            Search
          </button>
          <a className="ml-2 text-[12px] underline underline-offset-4" href="/api/admin/export?type=waitlist">
            Download CSV
          </a>
        </form>
      </div>
      <div className="overflow-x-auto border border-line">
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <thead className="border-b border-line">
            <tr>
              {["Email", "WhatsApp", "Interested in", "Joined"].map((h) => (
                <th key={h} scope="col" className="label px-3 py-2 font-normal text-muted">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-muted">
                  {q ? "No one matches that search." : "No one has signed up yet."}
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-0">
                <td className="px-3 py-2 font-semibold">
                  <a href={`mailto:${r.email}`} className="underline underline-offset-4">
                    {r.email}
                  </a>
                </td>
                <td className="px-3 py-2 tabular-nums">
                  {r.phone ? (
                    <a href={`https://wa.me/${r.phone.replace(/\D/g, "")}`} className="underline underline-offset-4" target="_blank" rel="noopener noreferrer">
                      {r.phone}
                    </a>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td className="px-3 py-2">{r.productName ?? r.productInterest ?? <span className="text-muted">Any design</span>}</td>
                <td className="px-3 py-2 text-muted">{fmtDate(r.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === WAITLIST_PAGE_LIMIT && (
        <p className="text-[13px] text-muted">Showing the newest {WAITLIST_PAGE_LIMIT}. Download the CSV for everyone.</p>
      )}
    </div>
  );
}

export default function WaitlistPage({ searchParams }: PageProps<"/admin/waitlist">) {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <Waitlist searchParams={searchParams} />
    </Suspense>
  );
}
