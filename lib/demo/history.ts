/**
 * Simulated mess history for the demo: students, the menu, plan purchases and top-ups, and 35 days of
 * meals (scans, wallet charges, cancellations, ratings, cooked vs leftover food).
 *
 * Every random draw comes from one seeded generator, called in a fixed order, so every fresh install
 * gets exactly the same history.
 */
import type { DB, Scan, Settings, Slot, Txn, User } from "../types";
import { SLOTS } from "../types";
import { hashPassword, id } from "../crypto";
import { addDays, hm, isoAt, weekday } from "../time";
import { DISHES, FIRST, LAST, ROTATION } from "./data";
import { must } from "../utils";

export const HISTORY_DAYS = 35;

/** Shared state while the demo database is being built. */
export interface SeedCtx {
  rand: () => number;
  pick: <T>(a: T[]) => T;
  now: Date;
  T: string;
  nowMin: number;
  settings: Settings;
  monthStart: string;
  monthEnd: string;
  users: User[];
  students: User[];
  menu: DB["menu"];
  txns: Txn[];
  scans: Scan[];
  optOuts: DB["optOuts"];
  ratings: DB["ratings"];
  foodRecords: DB["foodRecords"];
  /** running wallet balance per student during the simulation */
  bal: Record<string, number>;
  /** kitchen issues per day, from what was actually served (inventory "consumed" log) */
  consumed: Record<string, Record<string, number>>;
}

const ATTEND: Record<Slot, number> = { breakfast: 0.62, lunch: 0.84, snacks: 0.52, dinner: 0.86 };
/** where in the serving window the rush peaks, and how spread out it is */
const PEAK: Record<Slot, [number, number]> = { breakfast: [0.42, 0.18], lunch: [0.28, 0.16], snacks: [0.3, 0.22], dinner: [0.35, 0.2] };
/** whole-day "mess leave" for the demo students: [from day, to day, reason] */
const LEAVE: Record<string, [number, number, string]> = { u_s02: [-17, -16, "Home for the weekend"], u_s01: [-10, -9, "Department trip"] };

function phoneFor(i: number): string {
  const n = String(400000000 + (((i + 1) * 104729) % 599999999));
  return `+91 9${n.slice(0, 4)} ${n.slice(4)}`;
}

/** Two staff accounts and 40 students; the first two students are the demo logins. */
export function seedUsers(c: SeedCtx): void {
  const { T, rand, pick, monthEnd } = c;
  const demoHash = hashPassword("student123");
  const commonHash = hashPassword("password123");
  c.users.push(
    {
      id: "u_admin",
      name: "Raghav Rao",
      email: "admin@campus.edu",
      passwordHash: hashPassword("admin123"),
      role: "admin",
      plan: "payg",
      wallet: 0,
      qrSecret: id(),
      diet: "veg",
      createdAt: isoAt(addDays(T, -120), 600),
      phone: "+91 98450 00001",
    },
    {
      id: "u_warden",
      name: "Dr. Shalini Menon",
      email: "warden@campus.edu",
      passwordHash: hashPassword("warden123"),
      role: "warden",
      plan: "payg",
      wallet: 0,
      qrSecret: id(),
      diet: "veg",
      createdAt: isoAt(addDays(T, -120), 600),
      phone: "+91 98450 00002",
    },
  );
  for (let i = 0; i < 40; i++) {
    const first = FIRST[i];
    const last = i === 0 ? "Sharma" : i === 1 ? "Iyer" : pick(LAST);
    const monthly = i === 1 || (i !== 0 && rand() < 0.55);
    c.users.push({
      id: `u_s${String(i + 1).padStart(2, "0")}`,
      name: `${first} ${last}`,
      email: i === 0 ? "aarav@campus.edu" : i === 1 ? "priya@campus.edu" : `${first.toLowerCase()}.${last.toLowerCase()}@campus.edu`,
      passwordHash: i < 2 ? demoHash : commonHash,
      role: "student",
      rollNo: `2024CS${String(i + 1).padStart(3, "0")}`,
      hostel: `Block ${"ABCD"[i % 4]}`,
      room: String(100 + ((i * 7) % 60) + 1),
      plan: monthly ? "monthly" : "payg",
      planValidUntil: monthly ? monthEnd : undefined,
      wallet: 0,
      qrSecret: id(),
      diet: rand() < 0.6 ? "veg" : "nonveg",
      createdAt: isoAt(addDays(T, -HISTORY_DAYS - 10), 600),
      phone: phoneFor(i),
    });
  }
  c.students.push(...c.users.filter((u) => u.role === "student"));
}

/** The weekly rotation from 35 days ago to a week ahead; Sunday lunch is the special. */
export function seedMenu(c: SeedCtx): void {
  for (let d = -HISTORY_DAYS; d <= 7; d++) {
    const date = addDays(c.T, d);
    const rot = ROTATION[weekday(date)];
    SLOTS.forEach((slot, i) =>
      c.menu.push({ id: id("m_"), date, slot, dishId: "dish_" + rot[i], special: weekday(date) === 0 && slot === "lunch" }),
    );
  }
}

const dishFor = (c: SeedCtx, date: string, slot: Slot) =>
  must(
    c.menu.find((m) => m.date === date && m.slot === slot),
    "menu entry",
  ).dishId;

/** Plan purchases for last month and this month, and an opening top-up for every pay-per-meal student. */
export function seedOpeningBalances(c: SeedCtx): void {
  for (const s of c.students.filter((u) => u.plan === "monthly")) {
    for (const m of [addDays(c.monthStart, -1).slice(0, 8) + "01", c.monthStart]) {
      c.txns.push({
        id: id("t_"),
        userId: s.id,
        type: "subscription",
        amount: 0,
        paid: c.settings.monthlyPlanPrice,
        note: `Monthly plan ${m.slice(0, 7)} (all meals)`,
        at: isoAt(m, 9 * 60 + 5),
        method: c.rand() < 0.5 ? "UPI" : "Card",
      });
    }
  }
  for (const s of c.students) {
    c.bal[s.id] = 0;
    if (s.plan !== "payg") continue;
    const amt = s.id === "u_s01" ? 2000 : c.pick([1000, 1500, 2000]);
    c.bal[s.id] = amt;
    c.txns.push({
      id: id("t_"),
      userId: s.id,
      type: "topup",
      amount: amt,
      paid: amt,
      note: "Wallet top-up via UPI",
      at: isoAt(addDays(c.T, -HISTORY_DAYS), 20 * 60),
      method: "UPI",
    });
  }
}

type Meal = { s: User; d: number; date: string; slot: Slot };

/** A cancelled meal; monthly-plan students get the rebate in their wallet. */
function cancelMeal(c: SeedCtx, { s, date, slot }: Meal, createdAt: string, note: string): void {
  const rebate = s.plan === "monthly" ? c.settings.skipRebate[slot] : 0;
  const o = { id: id("o_"), userId: s.id, date, slot, createdAt, rebate } as DB["optOuts"][number];
  if (rebate) {
    const t: Txn = { id: id("t_"), userId: s.id, type: "rebate", amount: rebate, note: `${note} — ${slot} ${date}`, at: createdAt };
    c.txns.push(t);
    o.rebateTxnId = t.id;
    c.bal[s.id] += rebate;
  }
  c.optOuts.push(o);
}

/** Arrival minute: roughly bell-shaped around the slot's rush, kept inside the serving window. */
function arrivalMinute(c: SeedCtx, slot: Slot, start: number, end: number): number {
  const [pos, spread] = PEAK[slot];
  const g = (c.rand() + c.rand() + c.rand() - 1.5) / 1.5;
  const m = Math.round(start + (pos + g * spread * 1.7) * (end - start));
  return Math.max(start, Math.min(end - 3, m));
}

/** Gate scan for a meal; pay-per-meal students are charged (topping up first if the wallet is short). */
function scanMeal(c: SeedCtx, { s, date, slot }: Meal, m: number, start: number): void {
  const price = c.settings.mealPrices[slot];
  const mode: Scan["mode"] = s.plan === "monthly" ? "plan" : "wallet";
  if (mode === "wallet" && c.bal[s.id] < price) {
    const amt = c.pick([500, 1000]);
    c.bal[s.id] += amt;
    c.txns.push({
      id: id("t_"),
      userId: s.id,
      type: "topup",
      amount: amt,
      paid: amt,
      note: "Wallet top-up via UPI",
      at: isoAt(date, Math.max(0, start - 30)),
      method: c.pick(["UPI", "UPI", "Card", "NetBanking"]),
    });
  }
  const scan: Scan = {
    id: id("sc_"),
    userId: s.id,
    date,
    slot,
    at: isoAt(date, m),
    charge: mode === "wallet" ? price : 0,
    mode,
    scannedBy: "u_admin",
    gate: c.pick(["Gate 1", "Gate 2"]),
  };
  if (mode === "wallet") {
    const dish = must(
      DISHES.find((x) => x.id === dishFor(c, date, slot)),
      "dish",
    );
    const t: Txn = {
      id: id("t_"),
      userId: s.id,
      type: "meal",
      amount: -price,
      note: `${slot[0].toUpperCase() + slot.slice(1)} — ${dish.name}`,
      at: scan.at,
      scanId: scan.id,
    };
    c.txns.push(t);
    scan.txnId = t.id;
    c.bal[s.id] -= price;
  }
  c.scans.push(scan);
}

/** About one in five diners rates the meal; two dishes are deliberately weak so insights have something to find. */
function maybeRate(c: SeedCtx, { s, date, slot }: Meal, m: number): void {
  if (c.rand() >= 0.22) return;
  const dishId = dishFor(c, date, slot);
  const base = dishId === "dish_sandwich" ? 2.6 : dishId === "dish_khichdi" ? 3.0 : 4.2;
  const stars = Math.max(1, Math.min(5, Math.round(base + (c.rand() - 0.5) * 2)));
  const comment =
    stars >= 4
      ? c.pick(["Tasty and hot!", "Loved it", "Good portion size", "Well seasoned"])
      : stars <= 2
        ? c.pick(["Too oily", "Served cold", "Bland today", "Undercooked"])
        : undefined;
  c.ratings.push({ id: id("r_"), userId: s.id, date, slot, dishId, stars, comment, at: isoAt(date, m + 25) });
}

function attendProbability(meal: Meal): number {
  const wd = weekday(meal.date);
  let p = ATTEND[meal.slot];
  if ((wd === 0 || wd === 6) && meal.slot === "breakfast") p -= 0.2;
  if (meal.s.plan === "monthly") p += 0.06;
  return p;
}

/** Habits the smart-suggestions model should learn: Priya sleeps in on Saturdays, Aarav skips Friday snacks. */
const habitualSkip = ({ s, date, slot }: Meal) => {
  const wd = weekday(date);
  return (s.id === "u_s02" && wd === 6 && slot === "breakfast") || (s.id === "u_s01" && wd === 5 && slot === "snacks");
};

/** One student and one meal: on leave, cancelled, absent, or served. Returns true when served. */
function simulateStudentMeal(c: SeedCtx, meal: Meal, start: number, end: number): boolean {
  const leave = LEAVE[meal.s.id];
  if (leave && meal.d >= leave[0] && meal.d <= leave[1]) {
    cancelMeal(c, meal, isoAt(addDays(c.T, leave[0] - 2), 19 * 60 + 15), `Mess leave (${leave[2]})`);
    return false;
  }
  if (habitualSkip(meal)) return false;
  if (c.rand() < 0.04) {
    cancelMeal(c, meal, isoAt(addDays(meal.date, -1), 21 * 60), "Meal cancelled before cutoff");
    return false;
  }
  if (c.rand() > attendProbability(meal)) return false;
  const m = arrivalMinute(c, meal.slot, start, end);
  if (meal.d === 0 && m > c.nowMin) return false;
  scanMeal(c, meal, m, start);
  maybeRate(c, meal, m);
  return true;
}

/** Ingredients issued to the kitchen for the plates served (last 10 days only, to keep stock moves short). */
function recordConsumption(c: SeedCtx, date: string, slot: Slot, served: number): void {
  const dish = must(
    DISHES.find((x) => x.id === dishFor(c, date, slot)),
    "dish",
  );
  const day = (c.consumed[date] ??= {});
  for (const ing of dish.ingredients) day[ing.itemId] = (day[ing.itemId] || 0) + ing.perPlate * served;
}

/** Cooked vs left over: the kitchen cooks 8–26% more than it serves, at about 0.42 kg a plate. */
function recordFood(c: SeedCtx, date: string, slot: Slot, served: number): void {
  const per = 0.42;
  const prepared = +(served * per * (1.08 + c.rand() * 0.18)).toFixed(1);
  const leftover = +(prepared - served * per * (0.97 + c.rand() * 0.05)).toFixed(1);
  c.foodRecords.push({ id: id("f_"), date, slot, preparedKg: prepared, leftoverKg: Math.max(0.3, leftover), served });
}

function simulateSlot(c: SeedCtx, d: number, slot: Slot): void {
  const date = addDays(c.T, d);
  const start = hm(c.settings.slots[slot].start);
  const end = hm(c.settings.slots[slot].end);
  if (d === 0 && start > c.nowMin) return; // not served yet today
  let served = 0;
  for (const s of c.students) if (simulateStudentMeal(c, { s, d, date, slot }, start, end)) served++;
  if (served && d >= -10) recordConsumption(c, date, slot, served);
  if (d < 0 || end < c.nowMin) recordFood(c, date, slot, served);
}

/** 35 days of meals up to now, then each student's wallet is set to their final balance. */
export function seedHistory(c: SeedCtx): void {
  for (let d = -HISTORY_DAYS; d <= 0; d++) for (const slot of SLOTS) simulateSlot(c, d, slot);
  for (const s of c.students) s.wallet = Math.round(c.bal[s.id]);
}
