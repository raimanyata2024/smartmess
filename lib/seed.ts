/**
 * Builds the demo database: 40 students and 35 days of realistic mess history, generated from a fixed
 * random seed so every fresh install (and every test run) starts from the same data.
 * The pieces live in lib/demo: static data, the meal simulation, complaints, and back-office records.
 */
import type { DB } from "./types";
import { addDays, dateKey, minutesOfDay, today } from "./time";
import { DEFAULT_SETTINGS, DISHES, INVENTORY, rng } from "./demo/data";
import { seedHistory, seedMenu, seedOpeningBalances, seedUsers, type SeedCtx } from "./demo/history";
import { seedComplaints, seedUpcoming } from "./demo/records";
import { seedAudit, seedBooks, seedNotifications } from "./demo/operations";

export { DEFAULT_SETTINGS, dateKey };

function newContext(): SeedCtx {
  const rand = rng(20261208);
  const now = new Date();
  const T = today();
  const monthStart = T.slice(0, 8) + "01";
  return {
    rand,
    pick: (a) => a[Math.floor(rand() * a.length)],
    now,
    T,
    nowMin: minutesOfDay(now),
    settings: structuredClone(DEFAULT_SETTINGS),
    monthStart,
    monthEnd: addDays(addDays(monthStart, 32).slice(0, 8) + "01", -1),
    users: [],
    students: [],
    menu: [],
    txns: [],
    scans: [],
    optOuts: [],
    ratings: [],
    foodRecords: [],
    bal: {},
    consumed: {},
  };
}

/** Generates the deterministic demo database (same output every run). */
export function buildSeed(): DB {
  const c = newContext();
  seedUsers(c);
  seedMenu(c);
  seedOpeningBalances(c);
  seedHistory(c);
  seedUpcoming(c);
  const seeded = seedComplaints(c);
  const books = seedBooks(c);
  const notifications = seedNotifications(c, seeded);
  return {
    version: 5,
    users: c.users,
    settings: c.settings,
    dishes: DISHES,
    menu: c.menu,
    optOuts: c.optOuts,
    scans: c.scans,
    txns: c.txns.sort((a, b) => a.at.localeCompare(b.at)),
    ratings: c.ratings,
    complaints: seeded.complaints,
    notifications,
    inventory: structuredClone(INVENTORY),
    stockMoves: books.stockMoves,
    foodRecords: c.foodRecords,
    expenses: books.expenses,
    audit: seedAudit(c, books, seeded.complaints, notifications),
  };
}
