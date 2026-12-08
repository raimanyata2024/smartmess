/** Personal smart suggestions learned from each student's own history. */
import { db } from "../db";
import { addDays, dateKey, minutesOfDay, today, weekday, fmtHM, DAY_NAMES, prettyDate } from "../time";
import type { Slot, User } from "../types";
import { SLOTS } from "../types";
import { dishById, hasEaten, scansOf } from "./core";
import { cutoffPassed, hasActivePlan, isOptedOut, slotTimes } from "./meals";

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
    if (hasEaten(userId, past, slot)) ate++;
  }
  return { p: (ate + 1) / (of + 2), ate, of };
}

/** Personal tips learned from the student's own history: skip habits, wallet runway, cheaper plan. */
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
      kind: "skip",
      tone: "amber",
      date: m.date,
      slot: m.slot,
      title: `Skip ${day} ${m.slot}?`,
      detail: `You didn't eat ${m.slot} on any of the last ${m.of} ${FULL_DAYS[weekday(m.date)]}. Cancel before ${fmtHM(slotTimes(m.slot).cutoff)} on ${prettyDate(m.date)} ${monthly ? `to get ${rs(s.skipRebate[m.slot])} back` : "so less food is cooked"}.`,
    });
  }

  const dish = badDishAhead(u, upcoming, t);
  if (dish) items.push(dish);

  if (!monthly) items.push(walletForecast(u, upcoming, t));
  const plan = planAdvice(u, monthly, t);
  if (plan) items.push(plan);

  const expectedMeals = +upcoming.reduce((sum, m) => sum + m.p, 0).toFixed(1);
  return { items, expectedMeals, upcomingCount: upcoming.length };
}

type Upcoming = { date: string; slot: Slot; p: number };

/** 3. Wallet forecast for pay-per-meal students: when does the balance run out at their usual pattern? */
function walletForecast(u: User, upcoming: Upcoming[], t: string): Suggestion {
  const s = db().settings;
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
  if (!runsOut)
    return {
      kind: "topup",
      tone: "green",
      title: "Wallet covers your next 7 days",
      detail: `Expected spend at your usual pattern: about ${rs(expected)} of your ${rs(u.wallet)}.`,
    };
  const need = Math.ceil((expected - u.wallet) / 100) * 100;
  return {
    kind: "topup",
    tone: runsOut <= addDays(t, 2) ? "red" : "amber",
    title: `Balance may run out by ${prettyDate(runsOut)}`,
    detail: `At your usual pattern you'll spend about ${rs(expected)} in the next 7 days and you have ${rs(u.wallet)}. Top up about ${rs(need)}.`,
  };
}

/** 4. Plan advisor: what the last 4 weeks would have cost on the other billing model. */
function planAdvice(u: User, monthly: boolean, t: string): Suggestion | null {
  const d = db();
  const s = d.settings;
  const from = addDays(t, -28);
  const eaten = scansOf(u.id).filter((x) => x.date >= from && x.date < t);
  if (eaten.length < 10) return null;
  const perMeal = Math.round((eaten.reduce((sum, x) => sum + s.mealPrices[x.slot], 0) * 30) / 28);
  const rebates = d.txns
    .filter((x) => x.userId === u.id && x.type === "rebate" && x.at.slice(0, 10) >= from)
    .reduce((sum, x) => sum + x.amount, 0);
  const planNet = s.monthlyPlanPrice - Math.round((rebates * 30) / 28);
  if (monthly) {
    return perMeal >= planNet
      ? {
          kind: "plan",
          tone: "green",
          title: `Your plan saves you about ${rs(perMeal - planNet)} a month`,
          detail: `Your last 4 weeks (${eaten.length} meals) would cost ${rs(perMeal)}/month pay-per-meal vs ${rs(planNet)} on the plan after rebates.`,
        }
      : {
          kind: "plan",
          tone: "amber",
          title: `Pay-per-meal would save you about ${rs(planNet - perMeal)} a month`,
          detail: `You ate ${eaten.length} meals in 4 weeks — ${rs(perMeal)}/month at meal prices vs ${rs(planNet)} on the plan after rebates.`,
        };
  }
  return perMeal > s.monthlyPlanPrice
    ? {
        kind: "plan",
        tone: "amber",
        title: `A monthly plan would save you about ${rs(perMeal - s.monthlyPlanPrice)}`,
        detail: `You ate ${eaten.length} meals in 4 weeks — about ${rs(perMeal)}/month pay-per-meal vs ${rs(s.monthlyPlanPrice)} for the plan.`,
      }
    : {
        kind: "plan",
        tone: "green",
        title: "Pay-per-meal is the cheaper option for you",
        detail: `About ${rs(perMeal)}/month at your pace (${eaten.length} meals in 4 weeks) vs ${rs(s.monthlyPlanPrice)} for the plan.`,
      };
}

/** 2. An upcoming dish the student rated badly, at a meal they normally attend. */
function badDishAhead(u: User, upcoming: (Upcoming & { canCancel: boolean })[], t: string): Suggestion | null {
  const d = db();
  for (const m of upcoming.filter((x) => x.canCancel && x.p >= 0.5 && x.date <= addDays(t, 3))) {
    const dishId = d.menu.find((e) => e.date === m.date && e.slot === m.slot)?.dishId;
    const last = d.ratings.filter((r) => r.userId === u.id && r.dishId === dishId).at(-1);
    if (dishId && last && last.stars <= 2) {
      return {
        kind: "dish",
        tone: "amber",
        date: m.date,
        slot: m.slot,
        title: `${dishById(d, dishId).name} is on ${DAY_NAMES[weekday(m.date)]} ${m.slot}`,
        detail: `You rated it ${last.stars}★ last time. Skip it before the cutoff if you plan to eat out.`,
      };
    }
  }
  return null;
}
