/** Demo back-office records: expenses, stock movements, notifications and the audit log. */
import type { DB } from "../types";
import { id } from "../crypto";
import { must } from "../utils";
import { addDays, isoAt, prettyDate, weekday } from "../time";
import { INVENTORY } from "./data";
import { HISTORY_DAYS, type SeedCtx } from "./history";
import { AARAV, ADMIN, PRIYA, ago, at, userOf, type SeededComplaints } from "./records";

type Books = { expenses: DB["expenses"]; stockMoves: DB["stockMoves"] };

/** Twice-weekly vendor delivery: every stock item topped up, booked as one grocery expense. */
function groceryDelivery(c: SeedCtx, date: string, books: Books): void {
  let total = 0;
  for (const it of INVENTORY) {
    const qty = Math.round(it.minQty * (0.17 + c.rand() * 0.1));
    const cost = Math.round(qty * it.costPerUnit);
    total += cost;
    books.stockMoves.push({
      id: id("sm_"),
      itemId: it.id,
      delta: qty,
      reason: "purchase",
      cost,
      at: isoAt(date, 7 * 60),
      note: "Vendor delivery",
    });
  }
  books.expenses.push({ id: id("e_"), date, category: "groceries", amount: total, note: "Vegetables, grains, dairy & meat delivery" });
}

/** One-off costs that match the complaints and fixes in the demo story. */
const ONE_OFF: Record<number, [DB["expenses"][number]["category"], number, string]> = {
  [-12]: ["maintenance", 8600, "Dishwasher repair"],
  [-17]: ["maintenance", 4200, "RO membrane replacement"],
  [-20]: ["other", 3100, "Hair nets, gloves & aprons"],
  [-1]: ["other", 2400, "Insulated roti boxes ×6"],
};

/** Running costs sized for a 40-student mess: wages weekly, gas weekly, utilities monthly in arrears, groceries twice a week. */
function dailyCosts(c: SeedCtx, d: number, books: Books): void {
  const date = addDays(c.T, d);
  const wd = weekday(date);
  const add = (category: DB["expenses"][number]["category"], amount: number, note: string, on = date) =>
    books.expenses.push({ id: id("e_"), date: on, category, amount, note });
  // a bill dated before the history window still belongs to this month
  if (d === -HISTORY_DAYS && !date.endsWith("-01")) add("utilities", 9800, "Electricity & water (previous month)", date.slice(0, 8) + "01");
  if (date.endsWith("-01")) add("utilities", 9800, "Electricity & water (previous month)");
  if (wd === 6) add("staff", 13800, "Weekly wages — 2 cooks & 3 helpers");
  if (wd === 1) add("gas", 4800, "Commercial LPG cylinders ×3");
  if (wd === 1 || wd === 4) groceryDelivery(c, date, books);
  const extra = ONE_OFF[d];
  if (extra) add(...extra);
}

/** Expenses, purchases, daily kitchen issues and a few spoilage write-offs. */
export function seedBooks(c: SeedCtx): Books {
  const books: Books = { expenses: [], stockMoves: [] };
  for (let d = -HISTORY_DAYS; d <= 0; d++) dailyCosts(c, d, books);
  for (const [date, items] of Object.entries(c.consumed)) {
    for (const [itemId, q] of Object.entries(items)) {
      const qty = Math.round(q * 10) / 10;
      if (qty > 0)
        books.stockMoves.push({
          id: id("sm_"),
          itemId,
          delta: -qty,
          reason: "consumed",
          cost: 0,
          at: isoAt(date, 21 * 60 + 45),
          note: "Issued to kitchen",
        });
    }
  }
  const spoil = (d: number, itemId: string, qty: number, note: string) => {
    if (INVENTORY.some((i) => i.id === itemId))
      books.stockMoves.push({ id: id("sm_"), itemId, delta: -qty, reason: "wasted", cost: 0, at: at(c, d, 8 * 60), note });
  };
  spoil(-9, "inv_curd", 6, "Curd batch discarded (sour)");
  spoil(-4, "inv_tomato", 3, "Spoiled in storage");
  spoil(-2, "inv_paneer", 1.5, "Past use-by date");
  return books;
}

type Note = DB["notifications"][number];
/** [recipient, title, body, sent at, kind, already read by the demo students] */
type NoteRow = [string, string, string, string, Note["kind"], boolean?];
const N = ([userId, title, body, when, kind, read = false]: NoteRow): Note => ({
  id: id("n_"),
  userId,
  title,
  body,
  at: when,
  readBy: read ? [AARAV, PRIYA] : [],
  kind,
});

/** Broadcasts, the demo students' own notifications, and staff alerts; newest first. */
export function seedNotifications(c: SeedCtx, { code, disputeA }: SeededComplaints): DB["notifications"] {
  const a = (d: number, min: number) => at(c, d, min);
  const h = (n: number) => ago(c, n);
  const r = c.settings.skipRebate;
  const lowRated = c.ratings.filter((x) => x.userId === AARAV).at(-1);
  // prettier-ignore
  const rows: NoteRow[] = [
    // broadcasts
    ["all", "Welcome to SmartMess", "Your meal pass, menu, wallet and complaints are now in one place. Show the live QR at the gate.", a(-34, 9 * 60), "system", true],
    ["all", "Water supply maintenance", "Sunday 6–8 AM: drinking water will be served from cans at the counter.", a(-21, 18 * 60), "system", true],
    ["all", "Hair nets & gloves now mandatory", "Following your feedback, all serving staff wear hair nets and gloves. Report any lapse in Complaints.", a(-15, 18 * 60), "system", true],
    ["all", "Monthly accounts published", `Last month's income, expenses and wastage are on the Mess Accounts page.`, a(-7, 19 * 60), "system", true],
    ["all", "Cut queues: check 'Best time to go'", "Lunch is quietest after 1:50 PM most days.", a(-2, 11 * 60), "system"],
    ["all", "Next week's menu is out", "Sunday lunch: Chicken Dum Biryani. Saturday dessert night is back!", a(-1, 18 * 60), "menu"],
    ["all", "Exam week: late-night tea counter", "From next Monday, tea & biscuits at the snacks counter from 10–11:30 PM.", h(4), "system"],
    // Aarav (pay-per-meal)
    [AARAV, "Wallet topped up", "₹500 added via UPI.", a(-1, 21 * 60 + 1), "wallet", true],
    ...(disputeA ? [[AARAV, `Dispute ${code("dispute_a")} upheld`, `₹${disputeA.refunded} refunded to your wallet.`, must(disputeA.resolvedAt, "refund time"), "wallet", true] as NoteRow] : []),
    [AARAV, `Complaint ${code("sanitizer")} resolved`, "Dispenser refilled; daily check added.", a(-5, 16 * 60), "complaint", true],
    [AARAV, `Complaint ${code("roti")} in progress`, "Mess committee replied: insulated roti boxes ordered.", a(0, Math.min(c.nowMin, 9 * 60)), "complaint"],
    [AARAV, "Dinner cancelled", `You won't be counted or charged for dinner on ${prettyDate(addDays(c.T, 2))}.`, h(6), "meal"],
    ...(lowRated ? [[AARAV, "Thanks for rating", `Your ${lowRated.stars}★ for ${lowRated.slot} was shared with the kitchen.`, lowRated.at, "meal", true] as NoteRow] : []),
    // Priya (monthly plan)
    [PRIYA, "Monthly plan renewed", `This month's plan is active — all meals covered until ${prettyDate(c.monthEnd)}.`, a(Number(c.monthStart.slice(8)) - Number(c.T.slice(8)), 9 * 60 + 6), "wallet", true],
    [PRIYA, "Mess leave saved", `Lunch, snacks and dinner cancelled for ${prettyDate(addDays(c.T, 4))} and ${prettyDate(addDays(c.T, 5))}. ₹${2 * (r.lunch + r.snacks + r.dinner)} rebate credited.`, h(20), "wallet"],
    [PRIYA, "Rebate credited", `₹${r.breakfast} for cancelling tomorrow's breakfast before the cutoff.`, h(3), "wallet"],
    [PRIYA, `Complaint ${code("paneer")} resolved`, "Paneer is now pan-fried before it goes in the gravy.", a(-11, 10 * 60), "complaint", true],
    [PRIYA, `Complaint ${code("labs")} in progress`, "Trial: breakfast until 9:45 AM on Tue/Thu.", a(-1, 12 * 60), "complaint"],
    // staff
    ["role:warden", `Complaint ${code("queue")} escalated`, "'Long queue at lunch counter' was not resolved within 48 hours.", a(-4, 13 * 60 + 20), "complaint"],
    ["role:warden", `Complaint ${code("water")} escalated`, "'Drinking water tastes odd' was not resolved within 48 hours.", a(-18, 8 * 60 + 30), "complaint"],
    ["role:warden", `Food-safety alert ${code("insect")}`, "'Small insect in the sambar at breakfast' was flagged as a possible health risk and sent to you straight away.", h(2), "complaint"],
    ["role:admin", `Food-safety alert ${code("insect")}`, "Possible health risk reported at breakfast. Check the batch and reply to the student.", h(2), "complaint"],
    ["role:admin", "Low stock alert", "Some items are below minimum stock — check Inventory.", a(0, Math.min(c.nowMin, 7 * 60 + 30)), "system"],
  ];
  return rows.map(N).sort((x, y) => y.at.localeCompare(x.at)); // newest first, like notify()
}

const cap1 = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Audit trail matching the seeded records: menu publishing, expenses, complaint handling, settings, broadcasts. */
export function seedAudit(c: SeedCtx, books: Books, complaints: DB["complaints"], notifications: DB["notifications"]): DB["audit"] {
  const audit: DB["audit"] = [];
  const A = (when: string, actor: string, action: string, detail: string) => audit.push({ id: id("a_"), at: when, actor, action, detail });
  for (let d = -HISTORY_DAYS; d <= 0; d++)
    if (weekday(addDays(c.T, d)) === 6) A(at(c, d, 18 * 60), ADMIN, "menu.publish", "Published menu for the next 7 days");
  for (const e of books.expenses)
    A(isoAt(e.date, 7 * 60 + 30), ADMIN, "expense.add", `${cap1(e.category)} ₹${e.amount.toLocaleString("en-IN")} — ${e.note}`);
  for (const cp of complaints) {
    A(cp.createdAt, userOf(c, cp.userId).name, "complaint.create", `${cp.code} ${cp.title}`);
    for (const r of cp.remarks) {
      const last = r === cp.remarks[cp.remarks.length - 1];
      if (r.by === "System") A(r.at, "System", "complaint.escalate", `${cp.code} escalated to warden after 48h`);
      else if (r.role !== "student")
        A(r.at, r.by, cp.status === "resolved" && last ? "complaint.resolve" : "complaint.update", `${cp.code}: ${r.text}`);
    }
    if (cp.refunded)
      A(
        must(cp.resolvedAt, "refund time"),
        ADMIN,
        "dispute.refund",
        `${cp.code}: refunded ₹${cp.refunded} to ${userOf(c, cp.userId).name}`,
      );
  }
  A(at(c, -25, 11 * 60), ADMIN, "settings.update", "Snacks price ₹25 → ₹30; snacks cancellation rebate ₹15 → ₹20");
  A(at(c, -14, 10 * 60), ADMIN, "settings.update", "Escalation SLA confirmed at 48 hours");
  for (const n of notifications.filter((x) => x.userId === "all")) A(n.at, ADMIN, "broadcast", n.title);
  return audit.sort((x, y) => y.at.localeCompare(x.at)); // newest first, like audit()
}
