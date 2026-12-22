import type { ReactNode } from "react";
import { SubHeader } from "@/components/shell/Shell";

export function ContentPage({ title, updated, children }: { title: string; updated?: string; children: ReactNode }) {
  return (
    <>
      <SubHeader back={{ href: "/", label: "Shop" }} title={title} />
      <article className="prose-page px-5 py-10 lg:px-10">
        {children}
        {updated && <p className="mt-10 text-[12px] text-muted">Last updated {updated}.</p>}
      </article>
    </>
  );
}
