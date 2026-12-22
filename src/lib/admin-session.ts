import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ADMIN_COOKIE, verifySession } from "./admin-auth";
import { env } from "./env";

export async function isAdmin(): Promise<boolean> {
  await connection(); // session checks compare against the current time: request-time only
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  return verifySession(token, env().SESSION_SECRET);
}

/** Call at the top of every admin page and every admin Server Action. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}
