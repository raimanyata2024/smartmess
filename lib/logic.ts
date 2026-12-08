import { db, mutate } from "./db";
import { hmac, id, safeEqual, APP_SECRET } from "./crypto";
import { addDays, dateKey, hm, hoursSince, minutesOfDay, monthKey, today, weekday, fmtHM, DAY_NAMES, prettyDate } from "./time";
import type { DB, Dish, Notification, Scan, Slot, User } from "./types";
import { SLOTS } from "./types";
import { PHOTO_LIBRARY, type Photo } from "./image-library";

/* ───────────────────────── helpers ───────────────────────── */

export function dishById(d: DB, dishId: string): Dish {
  return d.dishes.find((x) => x.id === dishId)!;
}

export function menuFor(date: string) {
  const d = db();
  return SLOTS.map((slot) => {
    const m = d.menu.find((x) => x.date === date && x.slot === slot);
    return { slot, entry: m, dish: m ? dishById(d, m.dishId) : undefined };
  });
}

export function avgRating(dishId: string): number {
  const r = db().ratings.filter((x) => x.dishId === dishId);
  if (!r.length) return 4.5;
  return +(r.reduce((s, x) => s + x.stars, 0) / r.length).toFixed(1);
}

export function audit(d: DB, actor: string, action: string, detail: string) {
  d.audit.unshift({ id: id("a_"), at: new Date().toISOString(), actor, action, detail });
  if (d.audit.length > 1000) d.audit.length = 1000;
}

export function notify(d: DB, userId: Notification["userId"], title: string, body: string, kind: Notification["kind"]) {
  d.notifications.unshift({ id: id("n_"), userId, title, body, at: new Date().toISOString(), readBy: [], kind });
}

export function notificationsFor(u: User) {
  return db().notifications.filter(
    (n) => n.userId === u.id || n.userId === "all" || n.userId === `role:${u.role}`,
  );
}

/** Admin uploads first, so a mess's own photo wins over a stock one for the same dish. */
export function allPhotos(): Photo[] {
  return [...(db().photos ?? []), ...PHOTO_LIBRARY];
}

/* ───────────────────────── slot timing ───────────────────────── */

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

export function isOptedOut(userId: string, date: string, slot: Slot) {
  return db().optOuts.some((o) => o.userId === userId && o.date === date && o.slot === slot);
}

export function setMealChoice(userId: string, date: string, slot: Slot, eating: boolean): { ok: boolean; message: string } {
  if (cutoffPassed(date, slot)) return { ok: false, message: "The cutoff for this meal has passed — plan is locked." };
  return mutate((d) => {
    const u = d.users.find((x) => x.id === userId)!;
    const existing = d.optOuts.find((o) => o.userId === userId && o.date === date && o.slot === slot);
    if (!eating) {
      if (existing) return { ok: true, message: "Already cancelled." };
      const subscribed = hasActivePlan(u, date);
      const rebate = subscribed ? d.settings.skipRebate[slot] : 0;
      const o = { id: id("o_"), userId, date, slot, createdAt: new Date().toISOString(), rebate } as DB["optOuts"][number];
      if (rebate) {
        const t = { id: id("t_"), userId, type: "rebate" as const, amount: rebate, note: `Meal cancelled before cutoff — ${slot} ${date}`, at: o.createdAt };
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
      d.txns.push({ id: id("t_"), userId, type: "rebate", amount: -existing.rebate, note: `Cancellation undone — ${slot} ${date}`, at: new Date().toISOString() });
      u.wallet -= existing.rebate;
    }
    d.optOuts = d.optOuts.filter((o) => o !== existing);
    return { ok: true, message: existing.rebate ? `Back on the list. ₹${existing.rebate} rebate reversed.` : "Back on the list — see you there!" };
  });
}

export function hasActivePlan(u: User, date = today()) {
  return u.plan === "monthly" && !!u.planValidUntil && u.planValidUntil >= date;
}

/* ───────────────────────── ⭐ moving QR pass ───────────────────────── */

function windowNow(now = Date.now()) {
  const w = db().settings.qrWindowSeconds * 1000;
  return { win: Math.floor(now / w), msLeft: w - (now % w), w };
}

function sigFor(u: User, win: number) {
  return hmac(`pass:${u.id}:${win}`, APP_SECRET + u.qrSecret).slice(0, 16);
}

/** Token shown inside the QR. Changes every `qrWindowSeconds`. */
export function passToken(u: User, now = Date.now()) {
  const { win, msLeft, w } = windowNow(now);
  return { token: `SM1.${u.id}.${win}.${sigFor(u, win)}`, msLeft, windowMs: w };
}

export function verifyToken(token: string, now = Date.now()): { ok: true; user: User; age: number } | { ok: false; reason: string } {
  const parts = token.trim().split(".");
  if (parts.length !== 4 || parts[0] !== "SM1") return { ok: false, reason: "Not a SmartMess meal pass." };
  const [, uid, winStr, sig] = parts;
  const u = db().users.find((x) => x.id === uid);
  if (!u || u.role !== "student") return { ok: false, reason: "Unknown student." };
  const win = Number(winStr);
  const { win: cur } = windowNow(now);
  // accept the current window and one previous one (network / camera lag)
  if (!(win === cur || win === cur - 1)) {
    return { ok: false, reason: "QR expired — this looks like an old screenshot. Ask the student to show the live pass." };
  }
  if (!safeEqual(sig, sigFor(u, win))) return { ok: false, reason: "Invalid signature — pass has been tampered with." };
  return { ok: true, user: u, age: cur - win };
}

export interface ScanResult {
  ok: boolean;
  reason?: string;
  student?: { name: string; rollNo?: string; hostel?: string; room?: string; plan: string; wallet: number };
  charge?: number;
  slot?: Slot;
  scanId?: string;
}

export function performScan(token: string, adminName: string, gate: string, slotOverride?: Slot): ScanResult {
  const v = verifyToken(token);
  if (!v.ok) return { ok: false, reason: v.reason };
  const slot = slotOverride || slotAt();
  if (!slot) return { ok: false, reason: "No meal is being served right now." };
  const date = today();
  return mutate((d) => {
    const u = d.users.find((x) => x.id === v.user.id)!;
    const student = { name: u.name, rollNo: u.rollNo, hostel: u.hostel, room: u.room, plan: u.plan, wallet: u.wallet };
    if (d.scans.some((s) => s.userId === u.id && s.date === date && s.slot === slot)) {
      audit(d, adminName, "scan.duplicate", `${u.name} tried a second ${slot} entry`);
      return { ok: false, reason: `Already served ${slot} today — duplicate entry blocked.`, student, slot };
    }
    if (d.optOuts.some((o) => o.userId === u.id && o.date === date && o.slot === slot)) {
      return { ok: false, reason: `Student cancelled ${slot} before the cutoff (and was refunded).`, student, slot };
    }
    const planCovers = hasActivePlan(u, date);
    const price = d.settings.mealPrices[slot];
    if (!planCovers && u.wallet < price) {
      return { ok: false, reason: `Insufficient wallet balance (₹${u.wallet}, meal costs ₹${price}).`, student, slot };
    }
    const m = d.menu.find((x) => x.date === date && x.slot === slot);
    const dish = m ? dishById(d, m.dishId) : undefined;
    const scan: Scan = { id: id("sc_"), userId: u.id, date, slot, at: new Date().toISOString(), charge: planCovers ? 0 : price, mode: planCovers ? "plan" : "wallet", scannedBy: adminName, gate };
    if (!planCovers) {
      const t = { id: id("t_"), userId: u.id, type: "meal" as const, amount: -price, note: `${slot[0].toUpperCase() + slot.slice(1)} — ${dish?.name ?? "Meal"}`, at: scan.at, scanId: scan.id };
      d.txns.push(t);
      scan.txnId = t.id;
      u.wallet -= price;
    }
    d.scans.push(scan);
    return { ok: true, student: { ...student, wallet: u.wallet }, charge: scan.charge, slot, scanId: scan.id };
  });
}

/* ───────────────────────── ⭐ why was I charged / disputes ───────────────────────── */

export function raiseDispute(userId: string, txnId: string, reason: string) {
  return mutate((d) => {
    const t = d.txns.find((x) => x.id === txnId && x.userId === userId);
    if (!t || t.type !== "meal") return { ok: false, message: "Only meal charges can be disputed." };
    if (d.complaints.some((c) => c.scanId === t.scanId && c.category === "billing_dispute"))
      return { ok: false, message: "A dispute for this charge already exists." };
    const scan = d.scans.find((s) => s.id === t.scanId);
    const code = nextComplaintCode(d);
    const now = new Date().toISOString();
    d.complaints.unshift({
      id: id("c_"), code, userId, category: "billing_dispute",
      title: `Dispute: ₹${-t.amount} charge — ${t.note}`,
      body: reason || "I don't think I ate this meal.",
      status: "open", createdAt: now, updatedAt: now, scanId: scan?.id, remarks: [],
    });
    notify(d, "role:admin", `Billing dispute ${code}`, `${d.users.find((u) => u.id === userId)?.name} disputed a ₹${-t.amount} charge.`, "complaint");
    audit(d, d.users.find((u) => u.id === userId)!.name, "dispute.raise", `${code} on txn ${t.id}`);
    return { ok: true, message: `Dispute ${code} raised. You'll be refunded if it's upheld.` };
  });
}

export function nextComplaintCode(d: DB) {
  const max = d.complaints.reduce((m, c) => Math.max(m, Number(c.code.split("-")[1]) || 0), 100);
  return `C-${max + 1}`;
}

/* ───────────────────────── 48h escalation ───────────────────────── */

export function runAutomations() {
  const d = db();
  const hours = d.settings.escalationHours;
  const due = d.complaints.filter(
    (c) => (c.status === "open" || c.status === "in_progress") && hoursSince(c.createdAt) >= hours,
  );
  if (!due.length) return;
  mutate((d) => {
    for (const c of d.complaints) {
      if (!due.some((x) => x.id === c.id)) continue;
      const now = new Date().toISOString();
      c.status = "escalated";
      c.escalatedAt = now;
      c.updatedAt = now;
      c.remarks.push({ by: "System", role: "admin", text: `Not resolved within ${hours} hours — escalated to the warden.`, at: now });
      notify(d, "role:warden", `Complaint ${c.code} escalated`, `'${c.title}' was not resolved within ${hours} hours.`, "complaint");
      notify(d, c.userId, `Complaint ${c.code} escalated`, "Your complaint has been forwarded to the hostel warden.", "complaint");
      audit(d, "System", "complaint.escalate", `${c.code} escalated to warden after ${hours}h`);
    }
  });
}

/* ───────────────────────── headcount + forecast ───────────────────────── */

export function plannedHeadcount(date: string, slot: Slot) {
  const d = db();
  const students = d.users.filter((u) => u.role === "student").length;
  const out = d.optOuts.filter((o) => o.date === date && o.slot === slot).length;
  return { students, optedOut: out, planned: students - out };
}

export function servedCount(date: string, slot: Slot) {
  return db().scans.filter((s) => s.date === date && s.slot === slot).length;
}

/** Explainable forecast: 4-week same-weekday weighted moving average blended with the planned count. */
export function forecast(date: string) {
  const weights = [0.4, 0.3, 0.2, 0.1];
  return SLOTS.map((slot) => {
    const history = weights.map((_, i) => servedCount(addDays(date, -7 * (i + 1)), slot));
    const wma = Math.round(history.reduce((s, v, i) => s + v * weights[i], 0));
    const { planned, students } = plannedHeadcount(date, slot);
    // historical turnout ratio among planned students
    const turnout = students ? wma / students : 0.8;
    const adjusted = Math.round(planned * turnout);
    const blended = Math.round(0.5 * wma + 0.5 * adjusted);
    const cook = Math.ceil(blended * 1.05);
    return { slot, history, wma, planned, adjusted, blended, cook };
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
      const it = d.inventory.find((i) => i.id === itemId)!;
      const afterUse = it.qty - qty;
      const toBuy = Math.max(0, Math.ceil(it.minQty - afterUse));
      return { item: it, required: +qty.toFixed(1), inStock: it.qty, toBuy, cost: Math.round(toBuy * it.costPerUnit) };
    })
    .sort((a, b) => b.toBuy - a.toBuy);
}

/* ───────────────────────── ⭐ best time to go ───────────────────────── */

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
    slot, buckets, max,
    best: { from: best.min, to: best.min + bucket, level: best.sameDay },
    peak: { from: worst.min, to: worst.min + bucket, level: worst.sameDay },
    live,
  };
}

export function crowdLevel(v: number, max: number): { label: string; tone: "green" | "amber" | "red" } {
  const r = v / (max || 1);
  if (r < 0.4) return { label: "Quiet", tone: "green" };
  if (r < 0.75) return { label: "Moderate", tone: "amber" };
  return { label: "Busy", tone: "red" };
}

/* ───────────────────────── finance + transparency ───────────────────────── */

export function finance(month = monthKey(today())) {
  const d = db();
  const inMonth = (iso: string) => monthKey(dateKey(new Date(iso))) === month;
  const subs = d.txns.filter((t) => t.type === "subscription" && inMonth(t.at)).reduce((s, t) => s + (t.paid || 0), 0);
  const mealCharges = d.txns.filter((t) => t.type === "meal" && inMonth(t.at)).reduce((s, t) => s - t.amount, 0);
  const rebates = d.txns.filter((t) => t.type === "rebate" && inMonth(t.at)).reduce((s, t) => s + t.amount, 0);
  const disputes = d.txns.filter((t) => t.type === "dispute_refund" && inMonth(t.at)).reduce((s, t) => s + t.amount, 0);
  const topups = d.txns.filter((t) => t.type === "topup" && inMonth(t.at)).reduce((s, t) => s + (t.paid || 0), 0);
  const income = subs + mealCharges - rebates - disputes;
  const exp = d.expenses.filter((e) => monthKey(e.date) === month);
  const byCat: Record<string, number> = {};
  exp.forEach((e) => (byCat[e.category] = (byCat[e.category] || 0) + e.amount));
  const expense = exp.reduce((s, e) => s + e.amount, 0);
  const fr = d.foodRecords.filter((f) => monthKey(f.date) === month);
  const prepared = fr.reduce((s, f) => s + f.preparedKg, 0);
  const leftover = fr.reduce((s, f) => s + f.leftoverKg, 0);
  const mealsServed = d.scans.filter((s) => monthKey(s.date) === month).length;
  const avgCostPerUnit = d.inventory.reduce((s, i) => s + i.costPerUnit, 0) / d.inventory.length;
  return {
    month, income, subs, mealCharges, rebates, disputes, topups, expense, byCat,
    net: income - expense, prepared: +prepared.toFixed(1), leftover: +leftover.toFixed(1),
    wastagePct: prepared ? +((leftover / prepared) * 100).toFixed(1) : 0,
    wastageValue: Math.round(leftover * 85), // ≈ ₹85 per kg of cooked food (ingredients + fuel)
    mealsServed, costPerMeal: mealsServed ? Math.round(expense / mealsServed) : 0, avgCostPerUnit,
  };
}

export function dailySeries(days = 14) {
  const d = db();
  const t = today();
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(t, -i);
    const fr = d.foodRecords.filter((f) => f.date === date);
    const prepared = fr.reduce((s, f) => s + f.preparedKg, 0);
    const leftover = fr.reduce((s, f) => s + f.leftoverKg, 0);
    const revenue = d.txns.filter((x) => x.type === "meal" && dateKey(new Date(x.at)) === date).reduce((s, x) => s - x.amount, 0);
    out.push({
      date: date.slice(5),
      served: d.scans.filter((s) => s.date === date).length,
      prepared: +prepared.toFixed(1),
      leftover: +leftover.toFixed(1),
      wastage: prepared ? +((leftover / prepared) * 100).toFixed(1) : 0,
      revenue,
    });
  }
  return out;
}

/* ───────────────────────── student stats ───────────────────────── */

export function studentStats(u: User) {
  const d = db();
  const month = monthKey(today());
  const mine = d.scans.filter((s) => s.userId === u.id);
  const thisMonth = mine.filter((s) => monthKey(s.date) === month);
  const daysSoFar = Number(today().slice(8, 10));
  const possible = daysSoFar * 4;
  const spent = d.txns.filter((t) => t.userId === u.id && t.type === "meal" && monthKey(dateKey(new Date(t.at))) === month).reduce((s, t) => s - t.amount, 0);
  const myRatings = d.ratings.filter((r) => r.userId === u.id);
  const openComplaints = d.complaints.filter((c) => c.userId === u.id && c.status !== "resolved");
  const optOuts = d.optOuts.filter((o) => o.userId === u.id);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today(), i - 6);
    const n = mine.filter((s) => s.date === date).length;
    return { day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][weekday(date)], meals: n, pct: Math.round((n / 4) * 100), today: i === 6 };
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

export function insights() {
  const d = db();
  const out: { tone: "red" | "amber" | "green"; title: string; detail: string }[] = [];
  const fin = finance();
  if (fin.wastagePct > 12) out.push({ tone: "red", title: `Wastage at ${fin.wastagePct}% this month`, detail: `Target is under 10%. Cooking to the forecast (+5% buffer) instead of a fixed quantity would save about ${Math.round(fin.leftover * 0.4)} kg.` });
  else out.push({ tone: "green", title: `Wastage under control (${fin.wastagePct}%)`, detail: "Keep cooking to the forecast numbers." });
  const byDish: Record<string, number[]> = {};
  d.ratings.forEach((r) => (byDish[r.dishId] ||= []).push(r.stars));
  Object.entries(byDish).forEach(([dishId, arr]) => {
    const avg = arr.reduce((s, x) => s + x, 0) / arr.length;
    if (avg < 3.2 && arr.length >= 5) out.push({ tone: "amber", title: `${dishById(d, dishId).name} rated ${avg.toFixed(1)}★`, detail: `Across ${arr.length} reviews. Consider changing the recipe or replacing it in the rotation.` });
  });
  const low = d.inventory.filter((i) => i.qty < i.minQty);
  if (low.length) out.push({ tone: "amber", title: `${low.length} items below minimum stock`, detail: low.map((i) => i.name).join(", ") });
  const esc = d.complaints.filter((c) => c.status === "escalated").length;
  if (esc) out.push({ tone: "red", title: `${esc} complaint(s) escalated to the warden`, detail: "Resolve open tickets within 48 hours to avoid escalation." });
  const peak = SLOTS.map((s) => crowdProfile(s)).sort((a, b) => b.peak.level - a.peak.level)[0];
  out.push({ tone: "green", title: `Busiest window: ${peak.slot} ${fmtHM(peak.peak.from)}`, detail: `~${peak.peak.level} students per 10 min. Open the second counter during this window.` });
  return out;
}

/* ───────────────────────── smart suggestions (personal, explainable) ─────────────────────────
 * A small per-student model learned from the last 4 weeks of that student's own scans and
 * cancellations. Every suggestion says what it is based on, so a student can see why it appeared. */

const FULL_DAYS = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
const rs = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export type Suggestion = {
  kind: "skip" | "dish" | "topup" | "plan";
  tone: "green" | "amber" | "red";
  title: string;
  detail: string;
  date?: string;
  slot?: Slot;
};

/** Chance the student eats this weekday + meal: Laplace-smoothed share of the last `weeks` same weekdays. */
export function eatProbability(userId: string, date: string, slot: Slot, weeks = 4) {
  const d = db();
  const user = d.users.find((u) => u.id === userId);
  const joined = user ? dateKey(new Date(user.createdAt)) : "0000-00-00";
  let ate = 0;
  let of = 0;
  for (let k = 1; k <= weeks; k++) {
    const past = addDays(date, -7 * k);
    if (past >= today() || past < joined) continue;
    of++;
    if (d.scans.some((s) => s.userId === userId && s.date === past && s.slot === slot)) ate++;
  }
  return { p: (ate + 1) / (of + 2), ate, of };
}

export function smartSuggestions(u: User, now = new Date()) {
  const d = db();
  const s = d.settings;
  const monthly = hasActivePlan(u);
  const t = dateKey(now);
  const nowMin = minutesOfDay(now);
  const items: Suggestion[] = [];

  // meals in the next 7 days that the student hasn't cancelled and that haven't started yet
  const upcoming: { date: string; slot: Slot; p: number; ate: number; of: number; canCancel: boolean }[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(t, i);
    for (const slot of SLOTS) {
      if (date === t && slotTimes(slot).start <= nowMin) continue;
      if (isOptedOut(u.id, date, slot)) continue;
      upcoming.push({ date, slot, ...eatProbability(u.id, date, slot), canCancel: !cutoffPassed(date, slot, now) });
    }
  }

  // 1. meals you usually skip → cancel before the cutoff (rebate, or less food cooked)
  const skips = upcoming.filter((m) => m.canCancel && m.of >= 3 && m.ate === 0).slice(0, 2);
  for (const m of skips) {
    const day = DAY_NAMES[weekday(m.date)];
    items.push({
      kind: "skip", tone: "amber", date: m.date, slot: m.slot,
      title: `Skip ${day} ${m.slot}?`,
      detail: `You didn't eat ${m.slot} on any of the last ${m.of} ${FULL_DAYS[weekday(m.date)]}. Cancel before ${fmtHM(slotTimes(m.slot).cutoff)} on ${prettyDate(m.date)} ${monthly ? `to get ${rs(s.skipRebate[m.slot])} back` : "so less food is cooked"}.`,
    });
  }

  // 2. an upcoming dish you rated badly, at a meal you normally attend
  for (const m of upcoming.filter((x) => x.canCancel && x.p >= 0.5 && x.date <= addDays(t, 3))) {
    const dishId = d.menu.find((e) => e.date === m.date && e.slot === m.slot)?.dishId;
    const mine = d.ratings.filter((r) => r.userId === u.id && r.dishId === dishId);
    const last = mine[mine.length - 1];
    if (dishId && last && last.stars <= 2) {
      items.push({
        kind: "dish", tone: "amber", date: m.date, slot: m.slot,
        title: `${dishById(d, dishId).name} is on ${DAY_NAMES[weekday(m.date)]} ${m.slot}`,
        detail: `You rated it ${last.stars}★ last time. Skip it before the cutoff if you plan to eat out.`,
      });
      break;
    }
  }

  // 3. wallet forecast for pay-per-meal students
  if (!monthly) {
    let running = u.wallet;
    let runsOut: string | null = null;
    let expected = 0;
    for (const m of upcoming) {
      const cost = m.p * s.mealPrices[m.slot];
      expected += cost;
      running -= cost;
      if (running < 0 && !runsOut) runsOut = m.date;
    }
    expected = Math.round(expected);
    if (runsOut) {
      const need = Math.ceil((expected - u.wallet) / 100) * 100;
      items.push({
        kind: "topup", tone: runsOut <= addDays(t, 2) ? "red" : "amber",
        title: `Balance may run out by ${prettyDate(runsOut)}`,
        detail: `At your usual pattern you'll spend about ${rs(expected)} in the next 7 days and you have ${rs(u.wallet)}. Top up about ${rs(need)}.`,
      });
    } else {
      items.push({ kind: "topup", tone: "green", title: "Wallet covers your next 7 days", detail: `Expected spend at your usual pattern: about ${rs(expected)} of your ${rs(u.wallet)}.` });
    }
  }

  // 4. plan advisor: what the last 4 weeks would have cost on the other model
  const from = addDays(t, -28);
  const eaten = d.scans.filter((x) => x.userId === u.id && x.date >= from && x.date < t);
  const perMeal = Math.round((eaten.reduce((sum, x) => sum + s.mealPrices[x.slot], 0) * 30) / 28);
  const rebates = d.txns.filter((x) => x.userId === u.id && x.type === "rebate" && x.at.slice(0, 10) >= from).reduce((sum, x) => sum + x.amount, 0);
  const planNet = s.monthlyPlanPrice - Math.round((rebates * 30) / 28);
  if (eaten.length >= 10) {
    if (monthly) {
      items.push(perMeal >= planNet
        ? { kind: "plan", tone: "green", title: `Your plan saves you about ${rs(perMeal - planNet)} a month`, detail: `Your last 4 weeks (${eaten.length} meals) would cost ${rs(perMeal)}/month pay-per-meal vs ${rs(planNet)} on the plan after rebates.` }
        : { kind: "plan", tone: "amber", title: `Pay-per-meal would save you about ${rs(planNet - perMeal)} a month`, detail: `You ate ${eaten.length} meals in 4 weeks — ${rs(perMeal)}/month at meal prices vs ${rs(planNet)} on the plan after rebates.` });
    } else {
      items.push(perMeal > s.monthlyPlanPrice
        ? { kind: "plan", tone: "amber", title: `A monthly plan would save you about ${rs(perMeal - s.monthlyPlanPrice)}`, detail: `You ate ${eaten.length} meals in 4 weeks — about ${rs(perMeal)}/month pay-per-meal vs ${rs(s.monthlyPlanPrice)} for the plan.` }
        : { kind: "plan", tone: "green", title: "Pay-per-meal is the cheaper option for you", detail: `About ${rs(perMeal)}/month at your pace (${eaten.length} meals in 4 weeks) vs ${rs(s.monthlyPlanPrice)} for the plan.` });
    }
  }

  const expectedMeals = +upcoming.reduce((sum, m) => sum + m.p, 0).toFixed(1);
  return { items, expectedMeals, upcomingCount: upcoming.length };
}
