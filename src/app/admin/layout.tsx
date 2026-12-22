import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { site } from "@/config/site";
import { logout } from "./actions";

export const metadata: Metadata = {
  title: { default: "Admin", template: `%s — ${site.name} admin` },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line bg-page px-4 py-2 lg:px-8">
        <Link href="/admin" className="wordmark shrink-0 text-lg">
          <span className="max-sm:hidden">{site.name} </span>
          <span className="text-muted">admin</span>
        </Link>
        <nav className="flex items-center gap-4 whitespace-nowrap text-[12px] max-sm:w-full max-sm:justify-between max-sm:gap-1 sm:gap-5" aria-label="Admin">
          <Link href="/admin" className="label">
            Orders
          </Link>
          <Link href="/admin/products" className="label">
            Products
          </Link>
          <Link href="/admin/stock" className="label">
            Stock
          </Link>
          <Link href="/admin/waitlist" className="label">
            Waitlist
          </Link>
          <form action={logout}>
            <button type="submit" className="label text-muted underline underline-offset-4">
              Log out
            </button>
          </form>
        </nav>
      </header>
      <main className="px-4 py-6 lg:px-8">{children}</main>
    </div>
  );
}
