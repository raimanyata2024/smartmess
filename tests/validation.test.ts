import { describe, expect, it } from "vitest";
import {
  checkBroadcast,
  checkComplaint,
  checkComplaintUpdate,
  checkExpense,
  checkGuest,
  checkStockMove,
  checkFoodRecord,
  checkLeave,
  checkMealChoice,
  checkRating,
  checkRegistration,
  checkTopUp,
  isDateKey,
  parseSettings,
} from "@/lib/validate";
import { DEFAULT_SETTINGS } from "@/lib/seed";

const ok = null;

describe("dates and meals", () => {
  it.each([
    ["2026-12-08", true],
    ["2026-02-30", false],
    ["08-12-2026", false],
    ["", false],
    [null, false],
    ["2026-12-08T00:00", false],
  ])("isDateKey(%s) = %s", (v, want) => {
    expect(isDateKey(v)).toBe(want);
  });
  it("rejects unknown meals and malformed dates", () => {
    expect(checkMealChoice("2026-12-08", "lunch")).toBe(ok);
    expect(checkMealChoice("2026-12-08", "brunch")).toMatch(/meal/i);
    expect(checkMealChoice("tomorrow", "lunch")).toMatch(/date/i);
  });
  it("leave must be a forward range of at most 30 days", () => {
    expect(checkLeave("2026-12-10", "2026-12-12")).toBe(ok);
    expect(checkLeave("2026-12-12", "2026-12-10")).toMatch(/range/i);
    expect(checkLeave("2026-12-01", "2027-01-15")).toMatch(/30 days/);
    expect(checkLeave("", "2026-12-10")).toMatch(/range/i);
  });
});

describe("money", () => {
  it.each([
    [500, ok],
    [50, ok],
    [10000, ok],
    [49, "err"],
    [10001, "err"],
    [-100, "err"],
    [NaN, "err"],
    [Infinity, "err"],
    [99.5, "err"],
    ["500", "err"],
  ])("top-up %s", (v, want) => {
    const r = checkTopUp(v);
    if (want === ok) expect(r).toBe(ok);
    else expect(r).toMatch(/₹50/);
  });
  it("expenses need a known category and a positive amount", () => {
    expect(checkExpense("gas", 4800, "LPG", "2026-12-07")).toBe(ok);
    expect(checkExpense("party", 100, "", "")).toMatch(/category/i);
    expect(checkExpense("gas", 0, "", "")).toMatch(/positive/i);
    expect(checkExpense("gas", NaN, "", "")).toMatch(/positive/i);
    expect(checkExpense("gas", 100, "", "yesterday")).toMatch(/date/i);
    expect(checkExpense("gas", 100, "x".repeat(201), "")).toMatch(/200/);
  });
});

describe("feedback and complaints", () => {
  it("ratings must be whole stars from 1 to 5", () => {
    expect(checkRating(4, "Nice")).toBe(ok);
    for (const bad of [0, 6, 3.5, NaN, -1]) expect(checkRating(bad, "")).toMatch(/1–5/);
    expect(checkRating(5, "x".repeat(301))).toMatch(/300/);
  });
  it("complaints need a category, a title and details within limits", () => {
    expect(checkComplaint("hygiene", "Dirty plates", "Plates were wet at lunch")).toBe(ok);
    expect(checkComplaint("aliens", "Dirty plates", "Plates were wet at lunch")).toMatch(/category/i);
    expect(checkComplaint("hygiene", "  ", "Plates were wet")).toMatch(/title/i);
    expect(checkComplaint("hygiene", "Dirty plates", "x".repeat(1001))).toMatch(/1000/);
  });
  it("broadcasts need a title", () => {
    expect(checkBroadcast("Menu out", "See the app")).toBe(ok);
    expect(checkBroadcast("   ", "body")).toMatch(/title/i);
  });
});

describe("kitchen records", () => {
  it("leftover can't exceed what was cooked; numbers must be real", () => {
    expect(checkFoodRecord("2026-12-08", "lunch", 20, 2)).toBe(ok);
    expect(checkFoodRecord("2026-12-08", "lunch", 20, 25)).toMatch(/exceed/);
    expect(checkFoodRecord("2026-12-08", "lunch", 0, 0)).toMatch(/positive/);
    expect(checkFoodRecord("2026-12-08", "lunch", 20, NaN)).toMatch(/positive/);
    expect(checkFoodRecord("2026-12-08", "supper", 20, 2)).toMatch(/meal/i);
  });
});

describe("registration", () => {
  const good = { name: "Asha Rao", email: "asha@campus.edu", password: "secret1", rollNo: "2024CS099" };
  it("accepts a normal sign-up", () => expect(checkRegistration(good)).toBe(ok));
  it.each([
    [{ name: "" }, /name/i],
    [{ email: "asha@" }, /email/i],
    [{ email: "asha campus.edu" }, /email/i],
    [{ password: "123" }, /6–128/],
    [{ rollNo: "<script>" }, /roll/i],
  ])("rejects %o", (patch, msg) => {
    expect(checkRegistration({ ...good, ...patch })).toMatch(msg);
  });
});

describe("mess settings", () => {
  const form = (patch: Record<string, string> = {}) => {
    const s = DEFAULT_SETTINGS;
    const v: Record<string, string> = {
      messName: s.messName,
      monthlyPlanPrice: String(s.monthlyPlanPrice),
      escalationHours: "48",
      qrWindowSeconds: "30",
    };
    for (const slot of ["breakfast", "lunch", "snacks", "dinner"] as const) {
      v[`price_${slot}`] = String(s.mealPrices[slot]);
      v[`rebate_${slot}`] = String(s.skipRebate[slot]);
      v[`start_${slot}`] = s.slots[slot].start;
      v[`end_${slot}`] = s.slots[slot].end;
      v[`cutoff_${slot}`] = s.slots[slot].cutoff;
    }
    Object.assign(v, patch);
    return (k: string) => v[k] ?? "";
  };
  it("accepts the current settings unchanged", () => {
    const r = parseSettings(form(), DEFAULT_SETTINGS);
    expect(r.ok).toBe(true);
  });
  it.each([
    [{ price_lunch: "-5" }, /price/],
    [{ price_lunch: "abc" }, /price/],
    [{ rebate_lunch: "500" }, /rebate can't be more/],
    [{ start_dinner: "25:00" }, /HH:MM/],
    [{ end_lunch: "11:00" }, /end after/],
    [{ cutoff_breakfast: "08:00" }, /cutoff/],
    [{ qrWindowSeconds: "2" }, /QR period/],
    [{ escalationHours: "0" }, /Escalation/],
    [{ messName: "" }, /Mess name/],
  ])("rejects %o without changing anything", (patch, msg) => {
    const r = parseSettings(form(patch), DEFAULT_SETTINGS);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toMatch(msg);
  });
});

describe("admin inputs", () => {
  it("complaint updates need a known status and a short remark", () => {
    expect(checkComplaintUpdate("resolved", "Refunded")).toBe(ok);
    expect(checkComplaintUpdate("deleted", "")).toMatch(/status/i);
    expect(checkComplaintUpdate("open", "x".repeat(1001))).toMatch(/1000/);
  });
  it("stock moves need a reason and a real, sane quantity", () => {
    expect(checkStockMove(25, "purchase", "Weekly order")).toBe(ok);
    expect(checkStockMove(-3, "adjust", "Recount")).toBe(ok);
    expect(checkStockMove(-3, "purchase", "")).toMatch(/positive/);
    expect(checkStockMove(0, "purchase", "")).toMatch(/quantity/);
    expect(checkStockMove(NaN, "wasted", "")).toMatch(/quantity/);
    expect(checkStockMove(1e9, "purchase", "")).toMatch(/quantity/);
    expect(checkStockMove(5, "stolen", "")).toMatch(/reason/);
  });
});

describe("guest bookings", () => {
  const T = "2026-12-08";
  it("needs a real name and a date within two weeks", () => {
    expect(checkGuest("Meena Sharma", "2026-12-09", "dinner", T)).toBe(ok);
    expect(checkGuest("D'Souza-Rao Jr.", "2026-12-09", "dinner", T)).toBe(ok);
    expect(checkGuest("", "2026-12-09", "dinner", T)).toMatch(/name/);
    expect(checkGuest("<script>", "2026-12-09", "dinner", T)).toMatch(/name/);
    expect(checkGuest("Meena", "2026-12-07", "dinner", T)).toMatch(/14 days/);
    expect(checkGuest("Meena", "2026-12-30", "dinner", T)).toMatch(/14 days/);
    expect(checkGuest("Meena", "2026-12-09", "brunch", T)).toMatch(/meal/i);
  });
});
