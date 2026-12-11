import "server-only";
import { cookies } from "next/headers";
import { db } from "./db";
import type { Role } from "./constants";

// Phase 1: no real auth. A cookie holds the user chosen in the role switcher.
// Phase 2 replaces this with company SSO (Microsoft Entra ID).
export const SESSION_COOKIE = "realise_uid";

export async function getCurrentUser() {
  const id = (await cookies()).get(SESSION_COOKIE)?.value;
  const user = id ? await db.user.findUnique({ where: { id } }) : null;
  return user ?? (await db.user.findFirst({ where: { role: "employee" }, orderBy: { name: "asc" } }));
}

export async function requireRole(...roles: Role[]) {
  const user = await getCurrentUser();
  if (!user || !roles.includes(user.role as Role)) throw new Error("Not allowed for this role");
  return user;
}

export const homeFor = (role: string) =>
  role === "manager" ? "/approvals" : role === "admin" ? "/insights" : "/progress";
