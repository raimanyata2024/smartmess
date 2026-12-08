/** Meal slots, cutoffs, cancellations with rebates, and plan status. */
import { db, mutate } from "../db";
import { id } from "../crypto";
import { addDays, dateKey, hm, minutesOfDay, today } from "../time";
import type { DB, Slot, User } from "../types";
import { SLOTS } from "../types";
import { must } from "../utils";

/* ───────────────────────── slot timing ───────────────────────── */

/** Start, end and cutoff times of a meal from the settings. */
export function slotTimes(slot: Slot) {
  const c = db().settings.slots[slot];
  return { start: hm(c.start), end: hm(c.end), cutoff: hm(c.cutoff) };
}

/** Cutoff for a given date/slot has passed? (dates in the past are always locked) */
export function cutoffPassed(date: string, slot: Slot, now = new Date()): boolean {
  const t = dateKey(now);
  if (date < t) return true;
  if (date > t) return false;
  return minutesOfDay(now) >= slotTimes(slot).cutoff;
}

/** The slot being served right now, or the next one (possibly tomorrow's breakfast). */
export function currentOrNextSlot(now = new Date()): { date: string; slot: Slot; serving: boolean } {
  const t = dateKey(now);
  const m = minutesOfDay(now);
  for (const slot of SLOTS) {
    const s = slotTimes(slot);
    if (m < s.end) return { date: t, slot, serving: m >= s.start };
  }
  return { date: addDays(t, 1), slot: "breakfast", serving: false };
}

/** Which slot should a scan at this moment count for? Allows 30 min early entry. */
export function slotAt(now = new Date()): Slot | null {
  const m = minutesOfDay(now);
  for (const slot of SLOTS) {
    const s = slotTimes(slot);
    if (m >= s.start - 30 && m <= s.end + 15) return slot;
  }
  return null;
}

/* ───────────────────────── meal plans / cancel + refund ───────────────────────── */

/** True if the student cancelled this meal. */
export function isOptedOut(userId: string, date: string, slot: Slot) {
  return db().optOuts.some((o) => o.userId === userId && o.date === date && o.slot === slot);
}

/** Cancels or restores one meal before its cutoff; idempotent, and handles the plan rebate. */
export function setMealChoice(userId: string, date: string, slot: Slot, eating: boolean): { ok: boolean; message: string } {
  if (cutoffPassed(date, slot)) return { ok: false, message: "The cutoff for this meal has passed — plan is locked." };
  return mutate((d) => {
    const u = must(
      d.users.find((x) => x.id === userId),
      "user",
    );
    const existing = d.optOuts.find((o) => o.userId === userId && o.date === date && o.slot === slot);
    if (!eating) {
      if (existing) return { ok: true, message: "Already cancelled." };
      const subscribed = hasActivePlan(u, date);
      const rebate = subscribed ? d.settings.skipRebate[slot] : 0;
      const o = { id: id("o_"), userId, date, slot, createdAt: new Date().toISOString(), rebate } as DB["optOuts"][number];
      if (rebate) {
        const t = {
          id: id("t_"),
          userId,
          type: "rebate" as const,
          amount: rebate,
          note: `Meal cancelled before cutoff — ${slot} ${date}`,
          at: o.createdAt,
        };
        d.txns.push(t);
        o.rebateTxnId = t.id;
        u.wallet += rebate;
      }
      d.optOuts.push(o);
      return {
        ok: true,
        message: rebate ? `Meal cancelled. ₹${rebate} credited to your wallet.` : "Meal cancelled — you won't be counted or charged.",
      };
    }
    if (!existing) return { ok: true, message: "You're marked as eating." };
    if (existing.rebate && existing.rebateTxnId) {
      // reverse the rebate since the student is eating after all
      d.txns.push({
        id: id("t_"),
        userId,
        type: "rebate",
        amount: -existing.rebate,
        note: `Cancellation undone — ${slot} ${date}`,
        at: new Date().toISOString(),
      });
      u.wallet -= existing.rebate;
    }
    d.optOuts = d.optOuts.filter((o) => o !== existing);
    return {
      ok: true,
      message: existing.rebate ? `Back on the list. ₹${existing.rebate} rebate reversed.` : "Back on the list — see you there!",
    };
  });
}

/** True if the student's monthly plan covers the date. */
export function hasActivePlan(u: User, date = today()) {
  return u.plan === "monthly" && !!u.planValidUntil && u.planValidUntil >= date;
}
