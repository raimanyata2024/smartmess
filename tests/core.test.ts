import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db, mutate, resetDb } from "@/lib/db";
import {
  crowdProfile,
  eatProbability,
  finance,
  forecast,
  passToken,
  performScan,
  raiseDispute,
  runAutomations,
  setMealChoice,
  shoppingList,
  smartSuggestions,
  verifyToken,
} from "@/lib/logic";
import { hashPassword, id, verifyPassword } from "@/lib/crypto";
import { matchPhoto, PHOTO_LIBRARY } from "@/lib/image-library";
import { addDays, hm, isoAt, today, weekday } from "@/lib/time";
import type { Slot, User } from "@/lib/types";
import { SLOTS } from "@/lib/types";

// Tue 8 Dec 2026, 1:00 PM IST — lunch is being served; lunch cutoff (10:00) has passed, dinner cutoff (17:00) hasn't.
const NOW = new Date("2026-12-08T07:30:00Z");

function addStudent(plan: "monthly" | "payg", wallet: number): User {
  const u: User = {
    id: id("u_t"),
    name: `Test ${plan}`,
    email: `${id()}@test.edu`,
    passwordHash: "x",
    role: "student",
    rollNo: id("R"),
    plan,
    planValidUntil: plan === "monthly" ? "2026-12-31" : undefined,
    wallet,
    qrSecret: id(),
    diet: "veg",
    createdAt: NOW.toISOString(),
  };
  mutate((d) => d.users.push(u));
  return u;
}
const wallet = (uid: string) => db().users.find((u) => u.id === uid)!.wallet;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  resetDb();
});
afterAll(() => vi.useRealTimers());

describe("rotating QR pass", () => {
  it("accepts a live token", () => {
    const u = addStudent("payg", 500);
    const v = verifyToken(passToken(u).token);
    expect(v.ok).toBe(true);
  });

  it("still accepts the previous window (camera/network lag) but not older ones", () => {
    const u = addStudent("payg", 500);
    const t = passToken(u).token;
    vi.setSystemTime(new Date(NOW.getTime() + 30_000));
    expect(verifyToken(t).ok).toBe(true);
    vi.setSystemTime(new Date(NOW.getTime() + 61_000));
    const v = verifyToken(t);
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.reason).toMatch(/expired/i);
  });

  it("rejects tampered, forged and malformed tokens", () => {
    const a = addStudent("payg", 500);
    const b = addStudent("payg", 500);
    const [, , win, sig] = passToken(a).token.split(".");
    const flipped = sig.slice(0, -1) + (sig.endsWith("x") ? "y" : "x"); // always a different last character
    expect(verifyToken(`SM1.${a.id}.${win}.${flipped}`).ok).toBe(false);
    expect(verifyToken(`SM1.${b.id}.${win}.${sig}`).ok).toBe(false); // a's signature on b's id
    expect(verifyToken("hello world").ok).toBe(false);
    expect(verifyToken("SM1.nobody.1.abc").ok).toBe(false);
  });

  it("a reset pass secret invalidates codes already on screen", () => {
    const u = addStudent("payg", 500);
    const t = passToken(u).token;
    mutate((d) => (d.users.find((x) => x.id === u.id)!.qrSecret = id()));
    expect(verifyToken(t).ok).toBe(false);
  });
});

describe("meal scan & charging", () => {
  it("charges a pay-per-meal student once and links the charge to the scan", () => {
    const u = addStudent("payg", 500);
    const r = performScan(passToken(u).token, "Staff", "Gate 1");
    expect(r.ok).toBe(true);
    expect(r.slot).toBe("lunch");
    expect(r.charge).toBe(db().settings.mealPrices.lunch);
    expect(wallet(u.id)).toBe(500 - db().settings.mealPrices.lunch);
    const txn = db().txns.find((t) => t.scanId === r.scanId);
    expect(txn?.type).toBe("meal");
  });

  it("blocks a duplicate entry for the same meal", () => {
    const u = addStudent("payg", 500);
    performScan(passToken(u).token, "Staff", "Gate 1");
    const again = performScan(passToken(u).token, "Staff", "Gate 2");
    expect(again.ok).toBe(false);
    expect(again.reason).toMatch(/duplicate/i);
    expect(wallet(u.id)).toBe(500 - db().settings.mealPrices.lunch);
  });

  it("does not charge a monthly subscriber", () => {
    const u = addStudent("monthly", 0);
    const r = performScan(passToken(u).token, "Staff", "Gate 1");
    expect(r.ok).toBe(true);
    expect(r.charge).toBe(0);
  });

  it("rejects insufficient balance and cancelled meals", () => {
    const poor = addStudent("payg", 10);
    expect(performScan(passToken(poor).token, "Staff", "Gate 1").reason).toMatch(/insufficient/i);
    const skipped = addStudent("payg", 500);
    mutate((d) => d.optOuts.push({ id: id(), userId: skipped.id, date: today(), slot: "lunch", createdAt: NOW.toISOString(), rebate: 0 }));
    expect(performScan(passToken(skipped).token, "Staff", "Gate 1").reason).toMatch(/cancelled/i);
  });

  it("refuses scans when no meal is being served", () => {
    vi.setSystemTime(new Date("2026-12-08T21:30:00Z")); // 3:00 AM IST
    const u = addStudent("payg", 500);
    expect(performScan(passToken(u).token, "Staff", "Gate 1").reason).toMatch(/no meal/i);
  });
});

describe("cancel before cutoff → money back", () => {
  it("locks meals whose cutoff has passed", () => {
    const u = addStudent("monthly", 0);
    const r = setMealChoice(u.id, today(), "lunch", false);
    expect(r.ok).toBe(false);
    expect(wallet(u.id)).toBe(0);
  });

  it("credits a subscriber's rebate and reverses it on undo", () => {
    const u = addStudent("monthly", 0);
    const rebate = db().settings.skipRebate.dinner;
    expect(setMealChoice(u.id, today(), "dinner", false).ok).toBe(true);
    expect(wallet(u.id)).toBe(rebate);
    expect(setMealChoice(u.id, today(), "dinner", false).message).toMatch(/already/i); // idempotent
    expect(wallet(u.id)).toBe(rebate);
    setMealChoice(u.id, today(), "dinner", true);
    expect(wallet(u.id)).toBe(0);
  });

  it("gives no rebate to pay-per-meal students (they simply aren't charged)", () => {
    const u = addStudent("payg", 100);
    setMealChoice(u.id, today(), "dinner", false);
    expect(wallet(u.id)).toBe(100);
  });
});

describe("why was I charged → dispute", () => {
  it("opens one billing dispute per meal charge", () => {
    const u = addStudent("payg", 500);
    const r = performScan(passToken(u).token, "Staff", "Gate 1");
    const txn = db().txns.find((t) => t.scanId === r.scanId)!;
    expect(raiseDispute(u.id, txn.id, "I was in the lab").ok).toBe(true);
    expect(raiseDispute(u.id, txn.id, "again").ok).toBe(false);
    const c = db().complaints.find((x) => x.scanId === r.scanId)!;
    expect(c.category).toBe("billing_dispute");
  });

  it("rejects disputes on non-meal or someone else's transactions", () => {
    const u = addStudent("payg", 500);
    const other = addStudent("payg", 500);
    const r = performScan(passToken(other).token, "Staff", "Gate 1");
    const txn = db().txns.find((t) => t.scanId === r.scanId)!;
    expect(raiseDispute(u.id, txn.id, "").ok).toBe(false);
  });
});

describe("48-hour escalation", () => {
  it("escalates unresolved complaints older than the SLA and leaves others alone", () => {
    const old = new Date(NOW.getTime() - 49 * 3600_000).toISOString();
    const fresh = new Date(NOW.getTime() - 2 * 3600_000).toISOString();
    mutate((d) => {
      d.complaints = [];
      d.complaints.push({
        id: "c_old",
        code: "C-900",
        userId: "u_s01",
        category: "hygiene",
        title: "Old",
        body: "x",
        status: "open",
        createdAt: old,
        updatedAt: old,
        remarks: [],
      });
      d.complaints.push({
        id: "c_new",
        code: "C-901",
        userId: "u_s01",
        category: "hygiene",
        title: "New",
        body: "x",
        status: "open",
        createdAt: fresh,
        updatedAt: fresh,
        remarks: [],
      });
      d.complaints.push({
        id: "c_done",
        code: "C-902",
        userId: "u_s01",
        category: "hygiene",
        title: "Done",
        body: "x",
        status: "resolved",
        createdAt: old,
        updatedAt: old,
        remarks: [],
      });
    });
    runAutomations();
    const s = (cid: string) => db().complaints.find((c) => c.id === cid)!.status;
    expect(s("c_old")).toBe("escalated");
    expect(s("c_new")).toBe("open");
    expect(s("c_done")).toBe("resolved");
    expect(db().notifications.some((n) => n.userId === "role:warden" && n.title.includes("C-900"))).toBe(true);
  });
});

describe("forecast → shopping list", () => {
  it("adds a 5% buffer to the blended forecast", () => {
    for (const f of forecast(addDays(today(), 1))) {
      expect(f.history).toHaveLength(4);
      expect(f.cook).toBe(Math.ceil(f.blended * 1.05));
      expect(f.cook).toBeGreaterThan(0);
    }
  });

  it("only orders what keeps stock above the minimum, priced per unit", () => {
    for (const row of shoppingList(addDays(today(), 1))) {
      expect(row.toBuy).toBeGreaterThanOrEqual(0);
      expect(row.inStock - row.required + row.toBuy).toBeGreaterThanOrEqual(row.item.minQty - 1);
      expect(row.cost).toBe(Math.round(row.toBuy * row.item.costPerUnit));
    }
  });
});

describe("best time to go", () => {
  it("recommends a window inside serving hours and away from the peak", () => {
    const p = crowdProfile("lunch");
    const s = db().settings.slots.lunch;
    expect(p.best.from).toBeGreaterThanOrEqual(hm(s.start));
    expect(p.best.to).toBeLessThanOrEqual(hm(s.end));
    expect(p.best.level).toBeLessThanOrEqual(p.peak.level);
  });
});

describe("transparency board", () => {
  it("income = plans + meal charges − rebates − dispute refunds", () => {
    const f = finance();
    expect(f.income).toBe(f.subs + f.mealCharges - f.rebates - f.disputes);
    expect(f.net).toBe(f.income - f.expense);
    expect(f.wastagePct).toBeGreaterThanOrEqual(0);
    expect(f.wastagePct).toBeLessThan(100);
  });
});

describe("photo auto-match", () => {
  it.each([
    ["Hyderabadi Chicken Biryani", /biryani/i],
    ["Vada Pav", /pav bhaji/i],
    ["Filter Coffee", /coffee/i],
    ["Gulab Jamun", /gulab jamun/i],
    ["Rava Kesari", /sweets/i],
    ["Paneer Tikka Masala", /paneer tikka/i],
  ])("%s → %s", (name, label) => {
    expect(matchPhoto(name, PHOTO_LIBRARY)?.label).toMatch(label);
  });

  it("returns nothing for unknown dishes so the emoji is used", () => {
    expect(matchPhoto("Pasta Arrabbiata", PHOTO_LIBRARY)).toBeUndefined();
  });

  it("every seeded dish has a photo, and every library photo is a full-resolution Unsplash image", () => {
    expect(db().dishes.filter((d) => !d.image)).toHaveLength(0);
    for (const p of PHOTO_LIBRARY) expect(p.url).toMatch(/^https:\/\/images\.unsplash\.com\/photo-[\w-]+\?w=3840/);
    expect(new Set(PHOTO_LIBRARY.map((p) => p.url)).size).toBe(PHOTO_LIBRARY.length); // no duplicates
  });
});

describe("passwords", () => {
  it("hashes with a salt and verifies only the right password", () => {
    const h = hashPassword("s3cret!");
    expect(h).not.toContain("s3cret!");
    expect(hashPassword("s3cret!")).not.toBe(h);
    expect(verifyPassword("s3cret!", h)).toBe(true);
    expect(verifyPassword("wrong", h)).toBe(false);
    expect(verifyPassword("x", "garbage")).toBe(false);
  });
});

describe("smart suggestions (personal model)", () => {
  /** a student who has eaten every meal for 4 weeks except the ones `skip` returns true for */
  function regular(plan: "monthly" | "payg", wallet: number, skip: (date: string, slot: Slot) => boolean) {
    const u = addStudent(plan, wallet);
    mutate((d) => {
      d.users.find((x) => x.id === u.id)!.createdAt = new Date(NOW.getTime() - 60 * 86400_000).toISOString();
      for (let i = 1; i <= 28; i++) {
        const date = addDays(today(), -i);
        for (const slot of SLOTS) {
          if (skip(date, slot)) continue;
          d.scans.push({
            id: id("sc_"),
            userId: u.id,
            date,
            slot,
            at: isoAt(date, hm(d.settings.slots[slot].start) + 10),
            charge: 0,
            mode: "plan",
            scannedBy: "u_admin",
            gate: "Gate 1",
          });
        }
      }
    });
    return db().users.find((x) => x.id === u.id)!;
  }

  it("learns a habit: suggests skipping the meal the student never attends on that weekday", () => {
    const wed = 3; // tomorrow, Wed 9 Dec
    const u = regular("monthly", 0, (date, slot) => weekday(date) === wed && slot === "dinner");
    expect(eatProbability(u.id, "2026-12-09", "dinner")).toMatchObject({ ate: 0, of: 4 });
    expect(eatProbability(u.id, "2026-12-09", "lunch")).toMatchObject({ ate: 4, of: 4 });
    const skips = smartSuggestions(u, NOW).items.filter((i) => i.kind === "skip");
    expect(skips).toHaveLength(1);
    expect(skips[0]).toMatchObject({ date: "2026-12-09", slot: "dinner" });
    expect(skips[0].detail).toMatch(new RegExp(`₹${db().settings.skipRebate.dinner}`)); // subscriber sees the rebate
  });

  it("warns a pay-per-meal student before the wallet runs out, with a top-up amount", () => {
    const u = regular("payg", 100, () => false);
    const topup = smartSuggestions(u, NOW).items.find((i) => i.kind === "topup")!;
    expect(topup.tone).toBe("red");
    expect(topup.title).toMatch(/run out/i);
    expect(topup.detail).toMatch(/Top up about ₹[\d,]+00/);
  });

  it("says the wallet is fine when it covers the week", () => {
    const u = regular("payg", 5000, () => false);
    const topup = smartSuggestions(u, NOW).items.find((i) => i.kind === "topup")!;
    expect(topup.tone).toBe("green");
  });

  it("recommends the monthly plan to someone who eats every meal on pay-per-meal", () => {
    const u = regular("payg", 5000, () => false);
    const plan = smartSuggestions(u, NOW).items.find((i) => i.kind === "plan")!;
    expect(plan.title).toMatch(/monthly plan would save/i);
  });

  it("makes no guesses for a brand-new student with no history", () => {
    const u = addStudent("monthly", 0);
    const r = smartSuggestions(u, NOW);
    expect(r.items.filter((i) => i.kind === "skip" || i.kind === "plan")).toHaveLength(0);
  });
});

describe("logic rejects bad input", () => {
  it("scanner rejects empty, oversized and junk tokens without crashing", () => {
    for (const t of ["", " ", "SM1....", "SM1.u_s01.abc.def", "x".repeat(5000), "SM1.u_s01.99999999999999999999.sig"]) {
      expect(performScan(t, "Staff", "Gate 1").ok).toBe(false);
    }
  });
  it("cannot change meals in the past or dispute unknown charges", () => {
    const u = addStudent("monthly", 0);
    expect(setMealChoice(u.id, addDays(today(), -1), "dinner", false).ok).toBe(false);
    expect(raiseDispute(u.id, "t_does_not_exist", "?").ok).toBe(false);
  });
});
