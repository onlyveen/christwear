"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Re-render the order page every 3s for up to 2 minutes while payment confirms. */
export function PendingRefresher() {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const id = setInterval(() => {
      n += 1;
      router.refresh();
      if (n >= 40) clearInterval(id);
    }, 3000);
    return () => clearInterval(id);
  }, [router]);
  return null;
}
