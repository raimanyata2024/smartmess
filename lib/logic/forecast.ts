/** Headcount forecast, shopping list and the best-time-to-go crowd model. */
import { db } from "../db";
import { addDays, minutesOfDay, today, weekday, fmtHM } from "../time";
import type { Slot } from "../types";
import { SLOTS } from "../types";
import { dishById, scanIndex } from "./core";
import { slotTimes } from "./meals";
import { must } from "../utils";

/* ───────────────────────── headcount + forecast ───────────────────────── */

/** Registered students, cancellations, guests and the planned count for one meal. */
export function plannedHeadcount(date: string, slot: Slot) {
  const d = db();
  const students = d.users.filter((u) => u.role === "student").length;
  const out = d.optOuts.filter((o) => o.date === date && o.slot === slot).length;
  const guests = (d.guestPasses ?? []).filter((g) => g.date === date && g.slot === slot && g.status !== "cancelled").length;
  return { students, optedOut: out, guests, planned: students - out + guests };
}

/** How many passes were scanned for one meal. */
export function servedCount(date: string, slot: Slot) {
  return scanIndex().servedBy.get(`${date}|${slot}`) ?? 0;
}

/** Explainable forecast: 4-week same-weekday weighted moving average blended with the planned count. */
export function forecast(date: string) {
  const weights = [0.4, 0.3, 0.2, 0.1];
  return SLOTS.map((slot) => {
    const history = weights.map((_, i) => servedCount(addDays(date, -7 * (i + 1)), slot));
    const wma = Math.round(history.reduce((s, v, i) => s + v * weights[i], 0));
    const { planned, students, guests } = plannedHeadcount(date, slot);
    // historical turnout ratio among planned students; booked guests are prepaid, so they all count
    const turnout = students ? wma / students : 0.8;
    const adjusted = Math.round((planned - guests) * turnout);
    const blended = Math.round(0.5 * wma + 0.5 * adjusted) + guests;
    const cook = Math.ceil(blended * 1.05);
    return { slot, history, wma, planned, guests, adjusted, blended, cook };
  });
}

/** Tomorrow's forecast × recipe → what to buy. */
export function shoppingList(date: string) {
  const d = db();
  const fc = forecast(date);
  const need: Record<string, number> = {};
  for (const f of fc) {
    const m = d.menu.find((x) => x.date === date && x.slot === f.slot);
    if (!m) continue;
    const dish = dishById(d, m.dishId);
    for (const ing of dish.ingredients) need[ing.itemId] = (need[ing.itemId] || 0) + ing.perPlate * f.cook;
  }
  return Object.entries(need)
    .map(([itemId, qty]) => {
      const it = must(
        d.inventory.find((i) => i.id === itemId),
        "stock item",
      );
      const afterUse = it.qty - qty;
      const toBuy = Math.max(0, Math.ceil(it.minQty - afterUse));
      return { item: it, required: +qty.toFixed(1), inStock: it.qty, toBuy, cost: Math.round(toBuy * it.costPerUnit) };
    })
    .sort((a, b) => b.toBuy - a.toBuy);
}

/* ───────────────────────── ⭐ best time to go ───────────────────────── */

/** Arrivals per time bucket over past weeks, the quietest and busiest windows, and the live count ('best time to go'). */
export function crowdProfile(slot: Slot, days = 28, bucket = 10) {
  const d = db();
  const { start, end } = slotTimes(slot);
  const t = today();
  const from = addDays(t, -days);
  const wd = weekday(t);
  const buckets: { min: number; label: string; avg: number; sameDay: number }[] = [];
  for (let m = start; m < end; m += bucket) buckets.push({ min: m, label: fmtHM(m), avg: 0, sameDay: 0 });
  const relevant = d.scans.filter((s) => s.slot === slot && s.date >= from && s.date < t);
  const dayCount = new Set(relevant.map((s) => s.date)).size || 1;
  const sameDays = new Set(relevant.filter((s) => weekday(s.date) === wd).map((s) => s.date)).size || 1;
  for (const s of relevant) {
    const m = minutesOfDay(new Date(s.at));
    const i = Math.floor((m - start) / bucket);
    if (i >= 0 && i < buckets.length) {
      buckets[i].avg += 1 / dayCount;
      if (weekday(s.date) === wd) buckets[i].sameDay += 1 / sameDays;
    }
  }
  buckets.forEach((b) => {
    b.avg = +b.avg.toFixed(1);
    b.sameDay = +b.sameDay.toFixed(1);
  });
  const max = Math.max(...buckets.map((b) => b.sameDay), 1);
  // best window: quietest bucket that's not in the last 15 minutes (food may run out)
  const candidates = buckets.filter((b) => b.min <= end - 20);
  const best = candidates.reduce((a, b) => (b.sameDay < a.sameDay ? b : a), candidates[0]);
  const worst = buckets.reduce((a, b) => (b.sameDay > a.sameDay ? b : a), buckets[0]);
  const live = d.scans.filter((s) => s.date === t && s.slot === slot && Date.now() - new Date(s.at).getTime() < bucket * 60_000).length;
  return {
    slot,
    buckets,
    max,
    best: { from: best.min, to: best.min + bucket, level: best.sameDay },
    peak: { from: worst.min, to: worst.min + bucket, level: worst.sameDay },
    live,
  };
}

/** Quiet / Moderate / Busy label and colour for a crowd count. */
export function crowdLevel(v: number, max: number): { label: string; tone: "green" | "amber" | "red" } {
  const r = v / (max || 1);
  if (r < 0.4) return { label: "Quiet", tone: "green" };
  if (r < 0.75) return { label: "Moderate", tone: "amber" };
  return { label: "Busy", tone: "red" };
}
