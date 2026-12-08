/**
 * Integration tests: real server actions, run end to end against a throwaway data store.
 * Only the Next.js request plumbing (cookies, headers, redirect, cache) is replaced.
 */
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const jar = vi.hoisted(() => ({ cookies: new Map<string, string>(), ip: "10.0.0.1" }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => (jar.cookies.has(k) ? { name: k, value: jar.cookies.get(k)! } : undefined),
    set: (k: string, v: string) => void jar.cookies.set(k, v),
    delete: (k: string) => void jar.cookies.delete(k),
  }),
  headers: async () => new Headers({ "x-forwarded-for": jar.ip }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw Object.assign(new Error(`REDIRECT ${to}`), { redirectTo: to });
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

import {
  complaintAction,
  weeklyReportAction,
  bookGuestAction,
  changePasswordAction,
  disputeAction,
  getPassTokenAction,
  loginAction,
  scanAction,
  settingsAction,
  setMenuAction,
  stockAction,
  topUpAction,
  updateComplaintAction,
} from "@/app/actions";
import { signSession, verifySession } from "@/lib/auth";
import { id } from "@/lib/crypto";
import { db, mutate, resetDb } from "@/lib/db";
import type { User } from "@/lib/types";

const NOW = new Date("2026-12-08T07:30:00Z"); // Tue 1:00 PM IST, lunch is being served

function form(fields: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}
function signInAs(userId: string) {
  const u = db().users.find((x) => x.id === userId)!;
  jar.cookies.set("sm_session", signSession(userId, u.sessionVersion ?? 0));
}
async function redirectOf(p: Promise<unknown>): Promise<string> {
  try {
    await p;
  } catch (e) {
    const to = (e as { redirectTo?: string }).redirectTo;
    if (to) return to;
    throw e;
  }
  throw new Error("expected a redirect");
}
function newStudent(wallet: number): User {
  const u: User = {
    id: id("u_t"),
    name: "Test Student",
    email: `${id()}@test.edu`,
    passwordHash: "x",
    role: "student",
    rollNo: id("R"),
    plan: "payg",
    wallet,
    qrSecret: id(),
    diet: "veg",
    createdAt: NOW.toISOString(),
  };
  mutate((d) => d.users.push(u));
  return u;
}
const user = (uid: string) => db().users.find((u) => u.id === uid)!;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  resetDb();
  jar.cookies.clear();
  jar.ip = `10.0.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
});
afterAll(() => vi.useRealTimers());

describe("sign-in", () => {
  it("a correct password sets a valid session cookie and opens the right home page", async () => {
    const to = await redirectOf(loginAction(null, form({ email: "ADMIN@campus.edu ", password: "admin123" })));
    expect(to).toBe("/admin/dashboard");
    expect(verifySession(jar.cookies.get("sm_session"))?.id).toBe("u_admin");
  });

  it("a wrong password is refused without saying which part was wrong", async () => {
    const r = await loginAction(null, form({ email: "admin@campus.edu", password: "nope" }));
    expect(r).toEqual({ ok: false, message: "Invalid email or password." });
    expect(jar.cookies.size).toBe(0);
  });

  it("locks an account after 5 wrong guesses, even with the right password", async () => {
    const email = "warden@campus.edu";
    for (let i = 0; i < 5; i++) await loginAction(null, form({ email, password: `guess${i}` }));
    const r = await loginAction(null, form({ email, password: "warden123" }));
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/Too many attempts/);
    vi.setSystemTime(new Date(NOW.getTime() + 11 * 60_000)); // window over
    expect(await redirectOf(loginAction(null, form({ email, password: "warden123" })))).toBe("/warden");
  });

  it("a forged or tampered cookie is not a session", () => {
    const good = signSession("u_admin");
    expect(verifySession(good)?.id).toBe("u_admin");
    expect(verifySession(good.replace("u_admin", "u_warden"))).toBeNull();
    expect(verifySession("u_admin.9999999999.deadbeef")).toBeNull();
  });
});

describe("role guards", () => {
  it("nobody signed in is sent to the login page", async () => {
    expect(await redirectOf(topUpAction(500, "UPI"))).toBe("/login");
  });
  it("a student can't run admin actions", async () => {
    const s = newStudent(100);
    signInAs(s.id);
    expect(await redirectOf(scanAction("SM1.x.y.z", "Gate A"))).toBe("/student/dashboard");
    expect(await redirectOf(stockAction("i_rice", 10, "purchase", ""))).toBe("/student/dashboard");
    expect(await redirectOf(settingsAction(null, form({})))).toBe("/student/dashboard");
  });
  it("the warden can resolve complaints but not edit the menu", async () => {
    signInAs("u_warden");
    expect(await redirectOf(setMenuAction("2026-12-09", "lunch", db().dishes[0].id, false))).toBe("/warden");
  });
});

describe("meal pass → charge → dispute → refund", () => {
  it("runs the whole billing-dispute workflow across three roles", async () => {
    const s = newStudent(400);
    const lunchPrice = db().settings.mealPrices.lunch;

    // 1. student opens the pass
    signInAs(s.id);
    const { token } = await getPassTokenAction();

    // 2. admin scans it at the counter: wallet is charged once, a second scan is refused
    signInAs("u_admin");
    const scan = await scanAction(token, "Gate A");
    expect(scan.ok).toBe(true);
    expect(user(s.id).wallet).toBe(400 - lunchPrice);
    const again = await scanAction(token, "Gate A");
    expect(again.ok).toBe(false);
    expect(user(s.id).wallet).toBe(400 - lunchPrice);

    // 3. student disputes the charge (only once)
    signInAs(s.id);
    const txn = db().txns.find((t) => t.userId === s.id && t.type === "meal")!;
    expect((await disputeAction(txn.id, "I was at home")).ok).toBe(true);
    expect((await disputeAction(txn.id, "again")).ok).toBe(false);
    const complaint = db().complaints.find((c) => c.userId === s.id)!;
    expect(complaint.category).toBe("billing_dispute");

    // 4. a student can't resolve their own dispute
    expect(await redirectOf(updateComplaintAction(complaint.id, "resolved", "", true))).toBe("/student/dashboard");

    // 5. warden upholds it: refunded once, logged in the audit trail, student notified
    signInAs("u_warden");
    expect((await updateComplaintAction(complaint.id, "closed" as never, "", true)).ok).toBe(false);
    const r = await updateComplaintAction(complaint.id, "resolved", "Gate log confirms absence", true);
    expect(r.ok).toBe(true);
    expect(user(s.id).wallet).toBe(400);
    await updateComplaintAction(complaint.id, "resolved", "", true);
    expect(user(s.id).wallet).toBe(400); // no double refund
    expect(db().audit.some((a) => a.action === "dispute.refund")).toBe(true);
    expect(db().notifications.some((n) => n.userId === s.id && /resolved/.test(n.title))).toBe(true);
  });
});

describe("account security", () => {
  it("changing the password signs out every other device", async () => {
    const before = await redirectOf(loginAction(null, form({ email: "aarav@campus.edu", password: "student123" })));
    expect(before).toBe("/student/dashboard");
    const otherDevice = jar.cookies.get("sm_session")!;

    expect((await changePasswordAction(null, form({ current: "wrong", next: "newpass1" }))).ok).toBe(false);
    const r = await changePasswordAction(null, form({ current: "student123", next: "newpass1" }));
    expect(r.ok).toBe(true);

    expect(verifySession(otherDevice)).toBeNull(); // old cookie revoked
    expect(verifySession(jar.cookies.get("sm_session"))?.email).toBe("aarav@campus.edu"); // this device kept
    jar.cookies.clear();
    expect((await loginAction(null, form({ email: "aarav@campus.edu", password: "student123" }))).ok).toBe(false);
  });
});

describe("money and settings", () => {
  it("top-ups accept real amounts and refuse bad ones", async () => {
    const s = newStudent(100);
    signInAs(s.id);
    for (const bad of [0, -500, 49, 10001, 99.5, NaN]) expect((await topUpAction(bad, "UPI")).ok).toBe(false);
    expect((await topUpAction(500, "bitcoin")).ok).toBe(false);
    expect(user(s.id).wallet).toBe(100);
    expect((await topUpAction(500, "UPI")).ok).toBe(true);
    expect(user(s.id).wallet).toBe(600);
  });

  it("settings with a bad value change nothing", async () => {
    signInAs("u_admin");
    const before = structuredClone(db().settings);
    const r = await settingsAction(null, form({ price_breakfast: "-10" }));
    expect(r.ok).toBe(false);
    expect(db().settings).toEqual(before);
  });

  it("menu and stock edits reject unknown dishes, dates and reasons", async () => {
    signInAs("u_admin");
    expect((await setMenuAction("2026-12-09", "lunch", "d_nope", false)).message).toMatch(/dish/i);
    expect((await setMenuAction("2026-13-40", "lunch", db().dishes[0].id, false)).message).toMatch(/date/i);
    const item = db().inventory[0];
    const qty = item.qty;
    expect((await stockAction(item.id, 5, "stolen" as never, "")).ok).toBe(false);
    expect((await stockAction(item.id, -5, "purchase", "")).ok).toBe(false);
    expect(db().inventory[0].qty).toBe(qty);
  });
});

describe("AI-assisted workflows (rule fallback, no API key)", () => {
  it("a food-safety complaint alerts the warden immediately instead of after 48 hours", async () => {
    const s = newStudent(100);
    signInAs(s.id);
    const r = await complaintAction("food_quality", "Insect in my dal", "Found an insect in the dal at lunch today.");
    expect(r.ok).toBe(true);
    expect(r.message).toMatch(/warden has been alerted/);
    const c = db().complaints.find((x) => x.userId === s.id)!;
    expect(c.triage).toMatchObject({ priority: "critical", safety: true });
    expect(c.status).toBe("open");
    expect(db().notifications.some((n) => n.userId === "role:warden" && n.title.includes(c.code) && /safety/i.test(n.title))).toBe(true);
  });

  it("an ordinary complaint waits for normal escalation", async () => {
    const s = newStudent(100);
    signInAs(s.id);
    await complaintAction("service", "Counter opened late", "Breakfast counter opened 10 minutes late.");
    const c = db().complaints.find((x) => x.userId === s.id)!;
    expect(c.triage?.safety).toBe(false);
    expect(db().notifications.some((n) => n.userId === "role:warden" && n.title.includes(c.code))).toBe(false);
  });

  it("admins and wardens can generate the weekly report; students can't", async () => {
    signInAs("u_warden");
    expect((await weeklyReportAction()).ok).toBe(true);
    expect(db().reports?.[0]).toMatchObject({ generatedBy: "Dr. Shalini Menon", source: "rules" });
    signInAs(newStudent(0).id);
    expect(await redirectOf(weeklyReportAction())).toBe("/student/dashboard");
  });

  it("guest booking validates input on the server", async () => {
    signInAs(newStudent(500).id);
    expect((await bookGuestAction("<img src=x>", "2026-12-09", "lunch")).ok).toBe(false);
    expect((await bookGuestAction("Meena Sharma", "2026-12-09", "lunch")).ok).toBe(true);
  });
});
