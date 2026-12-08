/** Demo records built on top of the simulated history: upcoming cancellations, complaints and disputes, refunds. */
import type { DB, Slot, Txn } from "../types";
import { id } from "../crypto";
import { ruleTriage } from "../logic/triage";
import { addDays, isoAt } from "../time";
import type { SeedCtx } from "./history";
import { must } from "../utils";

export const AARAV = "u_s01";
export const PRIYA = "u_s02";
export const ADMIN = "Raghav Rao";
export const WARDEN = "Dr. Shalini Menon";

export const userOf = (c: SeedCtx, uid: string) =>
  must(
    c.users.find((u) => u.id === uid),
    "user",
  );
/** ISO time `d` days from today at `min` minutes past midnight (IST). */
export const at = (c: SeedCtx, d: number, min: number) => isoAt(addDays(c.T, d), min);
/** ISO time `h` hours ago. */
export const ago = (c: SeedCtx, h: number) => new Date(c.now.getTime() - h * 3600_000).toISOString();

type Skip = { uid: string; d: number; slot: Slot; why: string; madeAt: string };

function futureSkip(c: SeedCtx, { uid, d, slot, why, madeAt }: Skip): void {
  const u = userOf(c, uid);
  const date = addDays(c.T, d);
  const rebate = u.plan === "monthly" ? c.settings.skipRebate[slot] : 0;
  const o = { id: id("o_"), userId: uid, date, slot, createdAt: madeAt, rebate } as DB["optOuts"][number];
  if (rebate) {
    const t: Txn = { id: id("t_"), userId: uid, type: "rebate", amount: rebate, note: `${why} — ${slot} ${date}`, at: madeAt };
    c.txns.push(t);
    o.rebateTxnId = t.id;
    u.wallet += rebate;
  }
  c.optOuts.push(o);
}

/** A realistic balance for the demo student, and upcoming cancellations so the menu shows "Skipped" and rebates. */
export function seedUpcoming(c: SeedCtx): void {
  const aarav = userOf(c, AARAV);
  if (aarav.wallet < 300) {
    c.txns.push({
      id: id("t_"),
      userId: AARAV,
      type: "topup",
      amount: 500,
      paid: 500,
      note: "Wallet top-up via UPI",
      at: at(c, -1, 21 * 60),
      method: "UPI",
    });
    aarav.wallet += 500;
  }
  const early = "Meal cancelled before cutoff";
  futureSkip(c, { uid: PRIYA, d: 1, slot: "breakfast", why: early, madeAt: ago(c, 3) });
  for (const d of [4, 5])
    for (const slot of ["lunch", "snacks", "dinner"] as Slot[])
      futureSkip(c, { uid: PRIYA, d, slot, why: "Mess leave (sister's wedding)", madeAt: ago(c, 20) });
  futureSkip(c, { uid: AARAV, d: 2, slot: "dinner", why: early, madeAt: ago(c, 6) });
  futureSkip(c, { uid: AARAV, d: 3, slot: "breakfast", why: early, madeAt: ago(c, 6) });
}

type Draft = Omit<DB["complaints"][number], "code" | "id"> & { key: string };
/** [key, student, category, title, details, filed at, status, staff remarks, extra fields] */
type Row = [string, string, Draft["category"], string, string, string, Draft["status"], Draft["remarks"]?, Partial<Draft>?];

const C = ([key, userId, category, title, body, createdAt, status, remarks = [], extra = {}]: Row): Draft => ({
  key,
  userId,
  category,
  title,
  body,
  createdAt,
  status,
  remarks,
  updatedAt: remarks.length ? remarks[remarks.length - 1].at : createdAt,
  ...(status === "resolved" && remarks.length ? { resolvedAt: remarks[remarks.length - 1].at } : {}),
  ...extra,
});

function complaintRows(c: SeedCtx): Row[] {
  const a = (d: number, min: number) => at(c, d, min);
  const h = (n: number) => ago(c, n);
  const escalated = (d: number, min: number) => ({
    by: "System",
    role: "admin" as const,
    text: "Not resolved within 48 hours — escalated to the warden.",
    at: a(d, min),
  });
  // prettier-ignore
  return [
    ["queue", "u_s09", "service", "Long queue at lunch counter", "Only one counter was open at 1 PM on Monday; waited 25 minutes and was late for class.", a(-6, 13 * 60 + 20), "escalated",
      [escalated(-4, 13 * 60 + 20), { by: WARDEN, role: "warden", text: "Asked the mess to open Counter 2 from 12:45 to 1:45 PM. Will review the crowd chart next week.", at: a(-3, 11 * 60) }],
      { escalatedAt: a(-4, 13 * 60 + 20) }],
    ["cooler", "u_s05", "hygiene", "Water cooler near Gate 2 not cleaned", "There is visible residue inside the cooler tap area.", a(-3, 13 * 60 + 10), "open"],
    ["sanitizer", AARAV, "hygiene", "Sanitizer dispenser empty", "Dispenser at the dining hall entrance is empty.", a(-5, 12 * 60 + 50), "resolved",
      [{ by: ADMIN, role: "admin", text: "Refilled; daily check added to the closing checklist.", at: a(-5, 16 * 60) }]],
    ["roti", AARAV, "food_quality", "Chapatis were dry at dinner", "Rotis were hard and cold by 8:30 PM. Please keep them in insulated containers.", a(-1, 20 * 60 + 40), "in_progress",
      [{ by: ADMIN, role: "admin", text: "Noted with the chef — insulated roti boxes ordered.", at: a(0, Math.min(c.nowMin, 9 * 60)) }]],
    ["paneer", PRIYA, "food_quality", "Paneer was undercooked at dinner", "Paneer cubes were raw inside and the gravy was too salty.", a(-12, 20 * 60 + 5), "resolved",
      [{ by: ADMIN, role: "admin", text: "Spoke to the cook; paneer is now pan-fried before it goes in the gravy and salt is checked before service.", at: a(-11, 10 * 60) },
       { by: "Priya Iyer", role: "student", text: "Much better this week, thanks!", at: a(-9, 21 * 60) }]],
    ["labs", PRIYA, "timing", "Breakfast closes before lab students can come", "Tuesday/Thursday labs end at 9:20 and breakfast closes at 9:30 — there's no time to eat.", a(-2, 9 * 60 + 40), "in_progress",
      [{ by: ADMIN, role: "admin", text: "Trial from next week: breakfast counter stays open until 9:45 AM on Tue/Thu.", at: a(-1, 12 * 60) }]],
    ["hair", "u_s14", "hygiene", "Hair found in dal", "Found a hair in the dal at lunch. Staff should wear hair nets.", a(-15, 13 * 60 + 5), "resolved",
      [{ by: ADMIN, role: "admin", text: "Apologies. Hair nets and gloves are now mandatory at the serving counter; supervisor does a check before each meal.", at: a(-15, 17 * 60) }]],
    ["water", "u_s21", "hygiene", "Drinking water tastes odd", "Water from the RO unit near the wash area has a metallic taste since Monday.", a(-20, 8 * 60 + 30), "resolved",
      [escalated(-18, 8 * 60 + 30), { by: WARDEN, role: "warden", text: "Water sample tested at the campus lab; RO membrane replaced and quarterly servicing scheduled.", at: a(-17, 15 * 60) }],
      { escalatedAt: a(-18, 8 * 60 + 30) }],
    ["curd", "u_s07", "food_quality", "Curd was sour", "Curd served at lunch was sour — probably not refrigerated.", a(-9, 13 * 60 + 30), "resolved",
      [{ by: ADMIN, role: "admin", text: "Curd is now set daily and stored in the walk-in cooler; batch from that day discarded.", at: a(-9, 18 * 60) }]],
    ["snacks", "u_s11", "service", "Snacks ran out by 5:15 PM", "Samosas were over within 30 minutes of snacks opening.", a(-7, 17 * 60 + 20), "resolved",
      [{ by: ADMIN, role: "admin", text: "Snacks quantity now follows the headcount forecast (+5%). Thanks for flagging.", at: a(-6, 10 * 60) }]],
    ["fans", "u_s17", "other", "Fans not working on the B side of the hall", "Three ceiling fans near the B-side tables have been off for two days.", a(-1, 14 * 60), "in_progress",
      [{ by: ADMIN, role: "admin", text: "Electrician booked for tomorrow morning.", at: a(-1, 18 * 60) }]],
    ["plates", "u_s23", "hygiene", "Plates are not dried properly", "Plates are stacked wet and smell of detergent.", h(40), "open"],
    ["insect", "u_s19", "food_quality", "Small insect in the sambar at breakfast", "Found a small black insect in my sambar bowl at the breakfast counter. Two friends at my table stopped eating too.", h(2), "open"],
    ["nonveg", "u_s28", "food_quality", "More non-veg options on weekdays", "Only one non-veg dinner on weekdays — can we add egg at breakfast twice a week?", h(3), "open"],
    ["upi", "u_s31", "other", "UPI top-up failed but money was debited", "Paid ₹500 via UPI on Friday night; bank shows debit but the wallet wasn't updated.", a(-4, 22 * 60 + 15), "resolved",
      [{ by: ADMIN, role: "admin", text: "Payment gateway confirmed the payment arrived late; ₹500 credited to the wallet.", at: a(-3, 11 * 60 + 30) }]],
  ];
}

/** Billing disputes linked to real scans: one upheld with a refund (Aarav), one still waiting. */
function disputeRows(c: SeedCtx): { rows: Row[]; upheld?: Txn } {
  const mealTxn = (uid: string, fromDay: number, toDay: number) =>
    c.txns.find((t) => t.userId === uid && t.type === "meal" && t.at >= at(c, fromDay, 0) && t.at < at(c, toDay, 0));
  const upheld = mealTxn(AARAV, -8, -5);
  const other = c.students.find((s) => s.plan === "payg" && s.id !== AARAV && mealTxn(s.id, -1, 0));
  const waiting = other && mealTxn(other.id, -1, 0);
  const rows: Row[] = [];
  if (upheld) {
    const refundedAt = new Date(new Date(upheld.at).getTime() + 26 * 3600_000).toISOString();
    rows.push([
      "dispute_a",
      AARAV,
      "billing_dispute",
      `Dispute: ${upheld.note}`,
      "I was in the lab during this meal and didn't eat — please check the scan.",
      isoAt(upheld.at.slice(0, 10), 22 * 60),
      "resolved",
      [
        {
          by: ADMIN,
          role: "admin",
          text: "Gate 2 tablet was in test mode that evening and double-logged some passes. Charge refunded.",
          at: refundedAt,
        },
      ],
      { scanId: upheld.scanId, refunded: -upheld.amount },
    ]);
  }
  if (other && waiting) {
    rows.push([
      "dispute_b",
      other.id,
      "billing_dispute",
      `Dispute: ${waiting.note}`,
      "I had cancelled this meal from the app, but I was still charged.",
      ago(c, 5),
      "open",
      [],
      { scanId: waiting.scanId },
    ]);
  }
  return { rows, upheld };
}

export type SeededComplaints = { complaints: DB["complaints"]; code: (key: string) => string; disputeA?: Draft };

/** Complaints in filing order with codes C-101…, triaged by the keyword rules, plus the refunds they led to. */
export function seedComplaints(c: SeedCtx): SeededComplaints {
  const disputes = disputeRows(c);
  const drafts = [...complaintRows(c), ...disputes.rows].map(C);
  drafts.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const complaints: DB["complaints"] = drafts.map((dr, i) => {
    const row = {
      ...dr,
      id: id("c_"),
      code: `C-${101 + i}`,
      triage: ruleTriage(dr.category, dr.title, dr.body),
    } as DB["complaints"][number] & { key?: string };
    delete row.key;
    return row;
  });
  const code = (key: string) => `C-${101 + drafts.findIndex((d) => d.key === key)}`;
  const disputeA = drafts.find((d) => d.key === "dispute_a");
  if (disputeA && disputes.upheld) {
    c.txns.push({
      id: id("t_"),
      userId: AARAV,
      type: "dispute_refund",
      amount: must(disputeA.refunded, "refund"),
      note: `Refund for disputed charge (${code("dispute_a")})`,
      at: must(disputeA.resolvedAt, "refund time"),
      scanId: disputes.upheld.scanId,
    });
    userOf(c, AARAV).wallet += must(disputeA.refunded, "refund");
  }
  // the UPI complaint was fixed with a manual credit
  const upi = must(
    drafts.find((d) => d.key === "upi"),
    "complaint draft",
  );
  c.txns.push({
    id: id("t_"),
    userId: "u_s31",
    type: "topup",
    amount: 500,
    paid: 500,
    note: "Wallet top-up via UPI (delayed confirmation)",
    at: must(upi.resolvedAt, "UPI fix time"),
    method: "UPI",
  });
  userOf(c, "u_s31").wallet += 500;
  return { complaints, code, disputeA };
}
