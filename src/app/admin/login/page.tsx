import type { Metadata } from "next";
import { ActionForm } from "../ActionForm";
import { login } from "../actions";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className="mx-auto mt-16 max-w-sm">
      <h1 className="text-xl font-bold">Admin log in</h1>
      <ActionForm action={login} className="mt-6 grid gap-3">
        <label className="grid gap-1">
          <span className="label text-muted">Password</span>
          <input name="password" type="password" required autoComplete="current-password" className="field" />
        </label>
        <button type="submit" className="btn">
          Log in
        </button>
      </ActionForm>
    </div>
  );
}
