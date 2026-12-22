"use client";

import { useFormStatus } from "react-dom";

export function SaveButton({ children }: { children: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn" disabled={pending}>
      {pending ? "Saving…" : children}
    </button>
  );
}
