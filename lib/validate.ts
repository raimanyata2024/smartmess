/**
 * Input validation shared by the server actions. Every function is pure and returns an
 * error message for the user, or null when the input is acceptable, so the rules can be
 * unit-tested without a request or a session.
 */
import { SLOTS, type ComplaintCategory, type Expense, type Settings, type Slot } from "./types";
import { addDays } from "./time";

/** Accepted complaint categories. */
export const COMPLAINT_CATEGORIES: ComplaintCategory[] = ["food_quality", "hygiene", "service", "billing_dispute", "timing", "other"];
/** Accepted expense categories. */
export const EXPENSE_CATEGORIES: Expense["category"][] = ["groceries", "staff", "utilities", "maintenance", "gas", "other"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** True for a real calendar date in YYYY-MM-DD form (rejects 2026-02-30). */
export function isDateKey(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v; // rejects 2026-02-30
}

/** True for one of the four meal names. */
export const isSlot = (v: unknown): v is Slot => typeof v === "string" && (SLOTS as string[]).includes(v);
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Validates the sign-up form; returns an error message or null. */
export function checkRegistration(i: { name: string; email: string; password: string; rollNo: string }): string | null {
  if (!i.name.trim() || i.name.length > 80) return "Enter your full name (up to 80 characters).";
  if (!EMAIL.test(i.email) || i.email.length > 120) return "Enter a valid email address.";
  if (i.password.length < 6 || i.password.length > 128) return "Password must be 6–128 characters.";
  if (!/^[A-Za-z0-9-]{3,20}$/.test(i.rollNo)) return "Roll number should be 3–20 letters or digits.";
  return null;
}

/** Validates a wallet top-up amount; returns an error message or null. */
export function checkTopUp(amount: unknown): string | null {
  if (!finite(amount) || !Number.isInteger(amount) || amount < 50 || amount > 10000)
    return "Top-up must be a whole amount between ₹50 and ₹10,000.";
  return null;
}

/** Validates the date and meal of an Eat / Skip choice; returns an error message or null. */
export function checkMealChoice(date: unknown, slot: unknown): string | null {
  if (!isDateKey(date)) return "Invalid date.";
  if (!isSlot(slot)) return "Invalid meal.";
  return null;
}

/** Validates a leave range (in order, at most 30 days); returns an error message or null. */
export function checkLeave(from: unknown, to: unknown): string | null {
  if (!isDateKey(from) || !isDateKey(to) || to < from) return "Pick a valid date range.";
  if (to > addDays(from, 30)) return "Leave can be at most 30 days.";
  return null;
}

/** Validates whole stars 1–5 and the comment length; returns an error message or null. */
export function checkRating(stars: unknown, comment: string): string | null {
  if (!finite(stars) || !Number.isInteger(stars) || stars < 1 || stars > 5) return "Rating must be 1–5 stars.";
  if (comment.length > 300) return "Keep the comment under 300 characters.";
  return null;
}

/** Validates a complaint's category, title and details; returns an error message or null. */
export function checkComplaint(category: unknown, title: string, body: string): string | null {
  if (!COMPLAINT_CATEGORIES.includes(category as ComplaintCategory)) return "Pick a category.";
  if (title.trim().length < 4 || body.trim().length < 6) return "Add a short title and a description.";
  if (title.length > 120 || body.length > 1000) return "Title up to 120 and description up to 1000 characters.";
  return null;
}

/** Validates a food record (leftover can't exceed cooked); returns an error message or null. */
export function checkFoodRecord(date: unknown, slot: unknown, preparedKg: unknown, leftoverKg: unknown): string | null {
  const meal = checkMealChoice(date, slot);
  if (meal) return meal;
  if (!finite(preparedKg) || !finite(leftoverKg) || preparedKg <= 0 || leftoverKg < 0 || preparedKg > 2000)
    return "Quantities must be positive numbers.";
  if (leftoverKg > preparedKg) return "Leftover can't exceed prepared quantity.";
  return null;
}

/** Validates an expense's category, amount, note and date; returns an error message or null. */
export function checkExpense(category: unknown, amount: unknown, note: string, date: string): string | null {
  if (!EXPENSE_CATEGORIES.includes(category as Expense["category"])) return "Pick a category.";
  if (!finite(amount) || amount <= 0 || amount > 10_000_000) return "Amount must be a positive number.";
  if (date && !isDateKey(date)) return "Invalid date.";
  if (note.length > 200) return "Keep the note under 200 characters.";
  return null;
}

/** Accepted complaint statuses. */
export const COMPLAINT_STATUSES = ["open", "in_progress", "resolved", "escalated"] as const;
/** Accepted reasons for a stock movement. */
export const STOCK_REASONS = ["purchase", "consumed", "wasted", "adjust"] as const;

/** Validates a complaint status change and remark; returns an error message or null. */
export function checkComplaintUpdate(status: unknown, remark: string): string | null {
  if (!(COMPLAINT_STATUSES as readonly unknown[]).includes(status)) return "Pick a valid status.";
  if (remark.length > 1000) return "Keep the remark under 1000 characters.";
  return null;
}

/** Validates a stock movement's quantity, reason and note; returns an error message or null. */
export function checkStockMove(delta: unknown, reason: unknown, note: string): string | null {
  if (!(STOCK_REASONS as readonly unknown[]).includes(reason)) return "Pick a reason.";
  if (!finite(delta) || delta === 0 || Math.abs(delta) > 100000) return "Enter a quantity.";
  if (reason !== "adjust" && delta < 0) return "Use a positive quantity (pick Adjust to reduce stock by hand).";
  if (note.length > 200) return "Keep the note under 200 characters.";
  return null;
}

/** Validates a guest booking's name, date and meal; returns an error message or null. */
export function checkGuest(guestName: string, date: unknown, slot: unknown, todayKey: string): string | null {
  const meal = checkMealChoice(date, slot);
  if (meal) return meal;
  const n = guestName.trim();
  if (n.length < 2 || n.length > 60 || !/^[\p{L} .'-]+$/u.test(n)) return "Enter the guest's name (letters only, up to 60 characters).";
  if ((date as string) < todayKey || (date as string) > addDays(todayKey, 14)) return "Guest meals can be booked up to 14 days ahead.";
  return null;
}

/** Validates a broadcast's title and body; returns an error message or null. */
export function checkBroadcast(title: string, body: string): string | null {
  if (!title.trim() || title.length > 120) return "Title required (up to 120 characters).";
  if (body.length > 1000) return "Message up to 1000 characters.";
  return null;
}

/** Parse the settings form. Returns the new settings or the first problem found; never half-applies. */
export function parseSettings(
  get: (key: string) => string,
  current: Settings,
): { ok: true; value: Settings } | { ok: false; message: string } {
  const next: Settings = structuredClone(current);
  const num = (key: string, min: number, max: number, label: string): number | string => {
    const raw = get(key).trim();
    const v = Number(raw);
    if (raw === "" || !Number.isFinite(v) || v < min || v > max) return `${label} must be between ${min} and ${max}.`;
    return v;
  };
  for (const s of SLOTS) {
    const price = num(`price_${s}`, 0, 1000, `${s} price`);
    if (typeof price === "string") return { ok: false, message: price };
    const rebate = num(`rebate_${s}`, 0, 1000, `${s} rebate`);
    if (typeof rebate === "string") return { ok: false, message: rebate };
    if (rebate > price) return { ok: false, message: `The ${s} rebate can't be more than its price.` };
    next.mealPrices[s] = price;
    next.skipRebate[s] = rebate;
    for (const k of ["start", "end", "cutoff"] as const) {
      const v = get(`${k}_${s}`).trim();
      if (!HHMM.test(v)) return { ok: false, message: `Use HH:MM for the ${s} ${k} time.` };
      next.slots[s][k] = v;
    }
    const { start, end, cutoff } = next.slots[s];
    if (start >= end) return { ok: false, message: `${s} must end after it starts.` };
    if (cutoff > start) return { ok: false, message: `The ${s} cutoff must be at or before the start time.` };
  }
  const plan = num("monthlyPlanPrice", 0, 50000, "Monthly plan price");
  if (typeof plan === "string") return { ok: false, message: plan };
  const esc = num("escalationHours", 1, 240, "Escalation hours");
  if (typeof esc === "string") return { ok: false, message: esc };
  const qr = num("qrWindowSeconds", 10, 120, "QR period");
  if (typeof qr === "string") return { ok: false, message: qr };
  const name = get("messName").trim();
  if (!name || name.length > 60) return { ok: false, message: "Mess name is required (up to 60 characters)." };
  next.monthlyPlanPrice = plan;
  next.escalationHours = esc;
  next.qrWindowSeconds = qr;
  next.messName = name;
  return { ok: true, value: next };
}
