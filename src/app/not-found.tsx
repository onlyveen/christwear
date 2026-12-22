import Image from "next/image";
import Link from "next/link";
import { site } from "@/config/site";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-start justify-center gap-4 px-6 lg:px-16">
      <Image src="/brand/logo.svg" alt={site.name} width={309} height={242} unoptimized className="h-20 w-auto" />
      <h1 className="text-2xl font-bold">This page isn&apos;t here.</h1>
      <Link href="/" className="btn">
        Back to the shop
      </Link>
    </div>
  );
}
