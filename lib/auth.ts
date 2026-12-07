import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { hmac, safeEqual } from "./crypto";
import type { Role, User } from "./types";

const COOKIE = "sm_session";
const MAX_AGE = 60 * 60 * 24 * 7;

export function signSession(userId: string): string {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = `${userId}.${exp}`;
  return `${payload}.${hmac("session:" + payload)}`;
}

export async function setSession(userId: string) {
  (await cookies()).set(COOKIE, signSession(userId), {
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
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 3) return null;
  const [uid, exp, sig] = parts;
  if (!safeEqual(sig, hmac(`session:${uid}.${exp}`))) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  return db().users.find((u) => u.id === uid) ?? null;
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
