/** Income, expenses, wastage and the daily series behind the transparency board. */
import { db } from "../db";
import { addDays, dateKey, monthKey, today } from "../time";

/* ───────────────────────── finance + transparency ───────────────────────── */

/** A month's open-books numbers: income by source, expenses by category, net, food wastage and cost per meal. */
export function finance(month = monthKey(today())) {
  const d = db();
  const inMonth = (iso: string) => monthKey(dateKey(new Date(iso))) === month;
  const subs = d.txns.filter((t) => t.type === "subscription" && inMonth(t.at)).reduce((s, t) => s + (t.paid || 0), 0);
  const mealCharges = d.txns.filter((t) => t.type === "meal" && inMonth(t.at)).reduce((s, t) => s - t.amount, 0);
  const rebates = d.txns.filter((t) => t.type === "rebate" && inMonth(t.at)).reduce((s, t) => s + t.amount, 0);
  const disputes = d.txns.filter((t) => t.type === "dispute_refund" && inMonth(t.at)).reduce((s, t) => s + t.amount, 0);
  const topups = d.txns.filter((t) => t.type === "topup" && inMonth(t.at)).reduce((s, t) => s + (t.paid || 0), 0);
  // guest meals are prepaid from the host's wallet; cancelled ones are refunded
  const guests = d.txns
    .filter((t) => (t.type === "guest_meal" || t.type === "guest_refund") && inMonth(t.at))
    .reduce((s, t) => s - t.amount, 0);
  const income = subs + mealCharges + guests - rebates - disputes;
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
    month,
    income,
    subs,
    mealCharges,
    guests,
    rebates,
    disputes,
    topups,
    expense,
    byCat,
    net: income - expense,
    prepared: +prepared.toFixed(1),
    leftover: +leftover.toFixed(1),
    wastagePct: prepared ? +((leftover / prepared) * 100).toFixed(1) : 0,
    wastageValue: Math.round(leftover * 85), // ≈ ₹85 per kg of cooked food (ingredients + fuel)
    mealsServed,
    costPerMeal: mealsServed ? Math.round(expense / mealsServed) : 0,
    avgCostPerUnit,
  };
}

/** Meals served, wallet revenue, food cooked and wasted per day for the last n days. */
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
