"use client";

import { useActionState, type ReactNode } from "react";
import type { ActionState } from "./actions";

/** Wraps a Server Action form and shows its success or error message. */
export function ActionForm({
  action,
  children,
  className,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className={className} aria-busy={pending}>
      {children}
      <span aria-live="polite" className="text-[12px]">
        {state.error && <span className="text-danger">{state.error}</span>}
        {state.ok && <span className="text-ok">{state.ok}</span>}
      </span>
    </form>
  );
}
