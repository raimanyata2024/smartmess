import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { hmac, safeEqual } from "./crypto";
import type { Role, User } from "./types";

const COOKIE = "sm_session";
const MAX_AGE = 60 * 60 * 24 * 7;

/** Cookie = `<userId>.<expiry>.<signature>`; the signature also covers the user's session version. */
export function signSession(userId: string, version = 0, now = Date.now()): string {
  const exp = Math.floor(now / 1000) + MAX_AGE;
  const payload = `${userId}.${exp}`;
  return `${payload}.${hmac(`session:${payload}:v${version}`)}`;
}

/** Returns the user a session cookie belongs to, or null if it is forged, expired or revoked. */
export function verifySession(raw: string | undefined, now = Date.now()): User | null {
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 3) return null;
  const [uid, exp, sig] = parts;
  if (!/^\d+$/.test(exp) || Number(exp) < now / 1000) return null;
  const u = db().users.find((x) => x.id === uid);
  if (!u) return null;
  return safeEqual(sig, hmac(`session:${uid}.${exp}:v${u.sessionVersion ?? 0}`)) ? u : null;
}

export async function setSession(userId: string) {
  const version = db().users.find((u) => u.id === userId)?.sessionVersion ?? 0;
  (await cookies()).set(COOKIE, signSession(userId, version), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  return verifySession((await cookies()).get(COOKIE)?.value);
}

export async function requireUser(roles?: Role[]): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/login");
  if (roles && !roles.includes(u.role)) redirect(homeFor(u.role));
  return u;
}

export function homeFor(role: Role) {
  return role === "student" ? "/student/dashboard" : role === "warden" ? "/warden" : "/admin/dashboard";
}
