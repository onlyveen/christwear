import type { ReactNode } from "react";
import { BagProvider } from "@/components/bag/BagProvider";
import { Shell } from "@/components/shell/Shell";
import { bagCatalog } from "@/lib/catalog";

export default async function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <BagProvider catalog={await bagCatalog()}>
      <Shell>{children}</Shell>
    </BagProvider>
  );
}
