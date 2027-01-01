import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import type { Role } from "./constants";

// Demo sign-in: one shared password for each group, then the person picks their name.
// It keeps strangers out. It does not prove who someone is within a group, so real
// employee data needs individual accounts first.
const SESSION_COOKIE = "realise_session";
const HOURS = 12;

export const GROUPS = [
  { key: "user", env: "DEMO_PASSWORD_USER", roles: ["employee"] },
  { key: "superior", env: "DEMO_PASSWORD_SUPERIOR", roles: ["manager"] },
  { key: "buyer", env: "DEMO_PASSWORD_BUYER", roles: ["admin", "sponsor"] },
] as const;
type Group = (typeof GROUPS)[number]["key"];
type Session = { uid: string; groups: Group[]; exp: number };

const secret = () => process.env.SESSION_SECRET ?? "";
/** Without all four settings nobody can sign in, rather than everybody. */
export const signInReady = () => secret().length >= 32 && GROUPS.every((g) => !!process.env[g.env]?.trim());

const sign = (body: string) => createHmac("sha256", secret()).update(body).digest("base64url");
const same = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export async function getSession(): Promise<Session | null> {
  const [body, mac] = ((await cookies()).get(SESSION_COOKIE)?.value ?? "").split(".");
  if (!body || !mac || !signInReady() || !same(mac, sign(body))) return null;
  try {
    const s = JSON.parse(Buffer.from(body, "base64url").toString()) as Session;
    return s.exp > Date.now() ? s : null;
  } catch {
    return null;
  }
}

async function save(s: Omit<Session, "exp">) {
  const body = Buffer.from(JSON.stringify({ ...s, exp: Date.now() + HOURS * 36e5 })).toString("base64url");
  (await cookies()).set(SESSION_COOKIE, `${body}.${sign(body)}`, { path: "/", sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production", maxAge: HOURS * 3600 });
}

/** Phones add capitals and spaces, so neither counts. */
const plain = (password: string) => password.replace(/\s/g, "").toLowerCase();

/** The password decides which group opens. Groups already open stay open, so a presenter can switch. */
export async function openGroup(password: string) {
  if (!signInReady()) return false;
  const found = GROUPS.filter((g) => same(plain(password), plain(process.env[g.env] as string)))[0];
  if (!found) return false;
  const s = await getSession();
  await save({ uid: s?.uid ?? "", groups: [...new Set([...(s?.groups ?? []), found.key])] });
  return true;
}

const allowed = (s: Session, role: string) => GROUPS.some((g) => s.groups.includes(g.key) && (g.roles as readonly string[]).includes(role));

export async function becomeUser(userId: string) {
  const s = await getSession();
  const user = s && (await db.user.findUnique({ where: { id: userId } }));
  if (!s || !user || !allowed(s, user.role)) return null;
  await save({ uid: user.id, groups: s.groups });
  return user;
}

export const endSession = async () => (await cookies()).delete(SESSION_COOKIE);

export async function getCurrentUser() {
  const s = await getSession();
  const user = s?.uid ? await db.user.findUnique({ where: { id: s.uid } }) : null;
  return s && user && allowed(s, user.role) ? user : null;
}

export async function requireRole(...roles: Role[]) {
  const user = await getCurrentUser();
  if (!user || !roles.includes(user.role as Role)) throw new Error("Not allowed for this role");
  return user;
}

export const homeFor = (role: string) =>
  role === "manager" ? "/review" : role === "employee" ? "/home" : "/overview";
