"use client";

import { useState } from "react";

export function WaitlistForm({ productInterest }: { productInterest?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setState("sending");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          phone: form.get("phone") || undefined,
          productInterest,
          website: form.get("website") || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
      setState("done");
    } catch (err) {
      setState("error");
      setMessage((err as Error).message);
    }
  }

  if (state === "done") {
    return (
      <p className="text-[15px]" role="status">
        You&apos;re on the list. We&apos;ll tell you the moment the drop opens.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-md gap-3" noValidate={false}>
      <label className="grid gap-1">
        <span className="label text-muted">Email</span>
        <input name="email" type="email" required autoComplete="email" className="field" />
      </label>
      <label className="grid gap-1">
        <span className="label text-muted">WhatsApp number (optional)</span>
        <input name="phone" type="tel" inputMode="tel" autoComplete="tel" className="field" placeholder="98765 43210" />
      </label>
      {/* Honeypot for bots; hidden from people and screen readers. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <button type="submit" className="btn mt-1" disabled={state === "sending"}>
        {state === "sending" ? "Adding…" : "Notify me"}
      </button>
      {state === "error" && (
        <p className="text-danger" role="alert">
          {message}
        </p>
      )}
    </form>
  );
}
