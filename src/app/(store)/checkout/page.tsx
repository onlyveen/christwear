import type { Metadata } from "next";
import Link from "next/link";
import { storeMode } from "@/config/site";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { SubHeader } from "@/components/shell/Shell";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  if (storeMode() !== "live") {
    return (
      <>
        <SubHeader back={{ href: "/" }} title="Checkout" />
        <div className="px-5 py-16 lg:px-10">
          <p className="text-[15px]">The store opens soon.</p>
          <Link href="/" className="btn mt-6">
            Join the waitlist
          </Link>
        </div>
      </>
    );
  }
  return (
    <>
      <SubHeader back={{ href: "/bag", label: "Bag" }} title="Checkout" />
      <CheckoutForm />
    </>
  );
}
