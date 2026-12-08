/** Student statistics and rule-based insights for the mess manager. */
import { db } from "../db";
import { addDays, dateKey, monthKey, today, weekday, fmtHM } from "../time";
import type { User } from "../types";
import { SLOTS } from "../types";
import { dishById, scansOf } from "./core";
import { crowdProfile } from "./forecast";
import { finance } from "./finance";

/* ───────────────────────── student stats ───────────────────────── */

/** A student's month: meals eaten, attendance, spend, ratings, open complaints and food saved. */
export function studentStats(u: User) {
  const d = db();
  const month = monthKey(today());
  const mine = scansOf(u.id);
  const thisMonth = mine.filter((s) => monthKey(s.date) === month);
  const daysSoFar = Number(today().slice(8, 10));
  const possible = daysSoFar * 4;
  const spent = d.txns
    .filter((t) => t.userId === u.id && t.type === "meal" && monthKey(dateKey(new Date(t.at))) === month)
    .reduce((s, t) => s - t.amount, 0);
  const myRatings = d.ratings.filter((r) => r.userId === u.id);
  const openComplaints = d.complaints.filter((c) => c.userId === u.id && c.status !== "resolved");
  const optOuts = d.optOuts.filter((o) => o.userId === u.id);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today(), i - 6);
    const n = mine.filter((s) => s.date === date).length;
    return {
      day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][weekday(date)],
      meals: n,
      pct: Math.round((n / 4) * 100),
      today: i === 6,
    };
  });
  return {
    mealsThisMonth: thisMonth.length,
    possible,
    attendance: possible ? Math.round((thisMonth.length / possible) * 100) : 0,
    spent,
    avgRating: myRatings.length ? +(myRatings.reduce((s, r) => s + r.stars, 0) / myRatings.length).toFixed(1) : 0,
    ratingsCount: myRatings.length,
    openComplaints,
    optOutCount: optOuts.length,
    rebateTotal: optOuts.reduce((s, o) => s + o.rebate, 0),
    savedKg: +(optOuts.length * 0.42).toFixed(1),
    week,
  };
}

/* ───────────────────────── rule-based insights ───────────────────────── */

/** Plain-language findings for the admin (wastage, ratings, demand, stock), each tagged red, amber or green. */
export function insights() {
  const d = db();
  const out: { tone: "red" | "amber" | "green"; title: string; detail: string }[] = [];
  const fin = finance();
  if (fin.wastagePct > 12)
    out.push({
      tone: "red",
      title: `Wastage at ${fin.wastagePct}% this month`,
      detail: `Target is under 10%. Cooking to the forecast (+5% buffer) instead of a fixed quantity would save about ${Math.round(fin.leftover * 0.4)} kg.`,
    });
  else out.push({ tone: "green", title: `Wastage under control (${fin.wastagePct}%)`, detail: "Keep cooking to the forecast numbers." });
  const byDish: Record<string, number[]> = {};
  d.ratings.forEach((r) => (byDish[r.dishId] ||= []).push(r.stars));
  Object.entries(byDish).forEach(([dishId, arr]) => {
    const avg = arr.reduce((s, x) => s + x, 0) / arr.length;
    if (avg < 3.2 && arr.length >= 5)
      out.push({
        tone: "amber",
        title: `${dishById(d, dishId).name} rated ${avg.toFixed(1)}★`,
        detail: `Across ${arr.length} reviews. Consider changing the recipe or replacing it in the rotation.`,
      });
  });
  const low = d.inventory.filter((i) => i.qty < i.minQty);
  if (low.length) out.push({ tone: "amber", title: `${low.length} items below minimum stock`, detail: low.map((i) => i.name).join(", ") });
  const esc = d.complaints.filter((c) => c.status === "escalated").length;
  if (esc)
    out.push({
      tone: "red",
      title: `${esc} complaint(s) escalated to the warden`,
      detail: "Resolve open tickets within 48 hours to avoid escalation.",
    });
  const peak = SLOTS.map((s) => crowdProfile(s)).sort((a, b) => b.peak.level - a.peak.level)[0];
  out.push({
    tone: "green",
    title: `Busiest window: ${peak.slot} ${fmtHM(peak.peak.from)}`,
    detail: `~${peak.peak.level} students per 10 min. Open the second counter during this window.`,
  });
  return out;
}
