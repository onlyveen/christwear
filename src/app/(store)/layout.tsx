import type { ReactNode } from "react";
import { BagProvider } from "@/components/bag/BagProvider";
import { Shell } from "@/components/shell/Shell";

export default function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <BagProvider>
      <Shell>{children}</Shell>
    </BagProvider>
  );
}
