import type { Metadata } from "next";
import { BagView } from "@/components/bag/BagView";
import { SubHeader } from "@/components/shell/Shell";

export const metadata: Metadata = { title: "Bag", robots: { index: false } };

export default function BagPage() {
  return (
    <>
      <SubHeader back={{ href: "/", label: "Continue shopping" }} title="Bag" />
      <BagView />
    </>
  );
}
