"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useBag } from "@/components/bag/BagProvider";
import { CartIcon, GridIcon } from "./Icons";
import { NAV } from "./nav";

export function BagButton() {
  const { count, ready } = useBag();
  return (
    <Link
      href="/bag"
      className="flex h-20 w-14 items-center justify-center bg-ink text-white"
      aria-label={ready && count > 0 ? `Bag, ${count} item${count === 1 ? "" : "s"}` : "Bag"}
    >
      <span className="relative">
        <CartIcon className="h-5 w-5" />
        {ready && count > 0 && (
          <span className="absolute -right-3 -top-3 flex h-4 min-w-4 items-center justify-center bg-white px-1 text-[10px] font-semibold text-ink">
            {count}
          </span>
        )}
      </span>
    </Link>
  );
}

export function MenuButton() {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-20 w-11 items-center justify-center lg:w-full"
        aria-label="Open menu"
        aria-haspopup="dialog"
      >
        <GridIcon className="h-3.5 w-3.5" />
      </button>
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        className="m-0 h-full max-h-none w-[min(86vw,360px)] max-w-none bg-page p-0 text-ink backdrop:bg-black/30"
        aria-label="Menu"
      >
        <div className="flex h-14 items-center justify-between border-b border-line px-5">
          <span className="label">Menu</span>
          <button type="button" onClick={() => setOpen(false)} className="label underline underline-offset-4">
            Close
          </button>
        </div>
        <nav className="flex flex-col">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="border-b border-line px-5 py-4 text-lg font-medium"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </dialog>
    </>
  );
}
