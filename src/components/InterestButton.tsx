"use client";

import { useEffect, useRef, useState } from "react";
import { WaitlistForm } from "@/components/WaitlistForm";

/** A button that opens the waitlist form in a dialog. Closes with Close, Esc or a click outside. */
export function InterestButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      d.querySelector<HTMLInputElement>("input[name=email]")?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className} aria-haspopup="dialog">
        Show Interest
      </button>
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        onMouseDown={(e) => {
          // The content fills the dialog, so only the backdrop has the dialog itself as target.
          if (e.target === e.currentTarget) setOpen(false);
        }}
        className="m-auto w-[min(92vw,440px)] bg-page p-0 text-left text-[14px] text-ink backdrop:bg-black/60"
        aria-labelledby="interest-title"
      >
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <h2 id="interest-title" className="text-[20px] font-bold leading-tight">
              Get first access
            </h2>
            <button type="button" onClick={() => setOpen(false)} className="label -m-2 p-2 underline underline-offset-4">
              Close
            </button>
          </div>
          <p className="mb-6 mt-2 text-muted">Leave your details and we&apos;ll tell you when the drop opens.</p>
          {/* Mounted only while open, so it starts fresh each time. */}
          {open && <WaitlistForm />}
        </div>
      </dialog>
    </>
  );
}
