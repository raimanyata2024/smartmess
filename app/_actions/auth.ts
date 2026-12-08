"use server";
/** Sign-in, registration, demo accounts and sign-out. */

import { rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { redirect } from "next/navigation";
import { db, mutate } from "@/lib/db";
import { clearSession, homeFor, setSession } from "@/lib/auth";
import { hashPassword, id, verifyPassword } from "@/lib/crypto";
import { audit, notify } from "@/lib/logic";
import { checkRegistration } from "@/lib/validate";
import { clientIp } from "./shared";
import type { Result } from "./shared";

/** Signs a user in with email and password, rate-limited per account and per IP. */
export async function loginAction(_: unknown, form: FormData): Promise<Result> {
  const email = String(form.get("email") || "")
    .trim()
    .toLowerCase()
    .slice(0, 120);
  const password = String(form.get("password") || "").slice(0, 128);
  // 5 attempts per email and 20 per IP every 10 minutes stops password guessing
  const ip = await clientIp();
  const byEmail = rateLimit(`login:${email}`, 5, 10 * 60_000);
  const byIp = rateLimit(`login-ip:${ip}`, 20, 10 * 60_000);
  if (!byEmail.ok || !byIp.ok) {
    const wait = Math.max(byEmail.ok ? 0 : byEmail.retryAfterSec, byIp.ok ? 0 : byIp.retryAfterSec);
    return { ok: false, message: `Too many attempts. Try again in ${Math.ceil(wait / 60)} min.` };
  }
  const u = db().users.find((x) => x.email === email);
  if (!u || !verifyPassword(password, u.passwordHash)) return { ok: false, message: "Invalid email or password." };
  resetRateLimit(`login:${email}`);
  await setSession(u.id);
  redirect(homeFor(u.role));
}

const DEMO: Record<string, string> = {
  student: "u_s01",
  subscriber: "u_s02",
  admin: "u_admin",
  warden: "u_warden",
};

/** Signs in as one of the demo accounts so judges can try each role. */
export async function demoLoginAction(kind: string) {
  const uid = DEMO[kind];
  const u = db().users.find((x) => x.id === uid);
  if (!u) return;
  await setSession(u.id);
  redirect(homeFor(u.role));
}

/** Creates a student account after validating the form, then signs the student in. */
export async function registerAction(_: unknown, form: FormData): Promise<Result> {
  const name = String(form.get("name") || "").trim();
  const email = String(form.get("email") || "")
    .trim()
    .toLowerCase();
  const password = String(form.get("password") || "");
  const rollNo = String(form.get("rollNo") || "").trim();
  const hostel = String(form.get("hostel") || "").trim();
  const room = String(form.get("room") || "").trim();
  const plan = form.get("plan") === "monthly" ? "monthly" : "payg";
  const invalid = checkRegistration({ name, email, password, rollNo });
  if (invalid) return { ok: false, message: invalid };
  if (!rateLimit(`register:${await clientIp()}`, 5, 60 * 60_000).ok)
    return { ok: false, message: "Too many sign-ups from this network. Try again later." };
  if (db().users.some((u) => u.email === email)) return { ok: false, message: "An account with this email already exists." };
  if (db().users.some((u) => u.rollNo === rollNo)) return { ok: false, message: "This roll number is already registered." };
  const uid = id("u_");
  mutate((d) => {
    d.users.push({
      id: uid,
      name,
      email,
      passwordHash: hashPassword(password),
      role: "student",
      rollNo,
      hostel,
      room,
      plan,
      wallet: 0,
      qrSecret: id(),
      diet: "veg",
      createdAt: new Date().toISOString(),
    });
    notify(
      d,
      uid,
      "Welcome to SmartMess 👋",
      plan === "monthly"
        ? "Buy your monthly plan from Payments to start eating."
        : "Top up your wallet from Payments — each meal is charged when your pass is scanned.",
      "system",
    );
    audit(d, name, "user.register", `${rollNo} registered (${plan})`);
  });
  await setSession(uid);
  redirect("/student/dashboard");
}

/** Clears the session cookie and returns to the home page. */
export async function logoutAction() {
  await clearSession();
  redirect("/login");
}
