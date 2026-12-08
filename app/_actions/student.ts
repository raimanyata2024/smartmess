"use server";
/** Student actions: meal choices, leave, wallet, plans, ratings, complaints, guest passes, disputes. */

import { rateLimit } from "@/lib/rate-limit";
import { db, mutate } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { id } from "@/lib/crypto";
import {
  audit,
  cutoffPassed,
  nextComplaintCode,
  notify,
  passToken,
  raiseDispute,
  setMealChoice,
  bookGuest,
  cancelGuest,
  triageComplaint,
} from "@/lib/logic";
import { addDays, today } from "@/lib/time";
import type { ComplaintCategory, Slot } from "@/lib/types";
import { SLOTS } from "@/lib/types";
import { checkComplaint, checkGuest, checkLeave, checkMealChoice, checkRating, checkTopUp } from "@/lib/validate";
import { revalidateAll } from "./shared";
import type { Result } from "./shared";
import { must } from "@/lib/utils";

/** Student: returns a freshly signed pass token and how long it stays valid. */
export async function getPassTokenAction() {
  const u = await requireUser(["student"]);
  return passToken(u);
}

/** Student: marks a meal as Eat or Skip before its cutoff; Skip on a monthly plan credits a rebate. */
export async function setMealAction(date: string, slot: Slot, eating: boolean): Promise<Result> {
  const u = await requireUser(["student"]);
  const invalid = checkMealChoice(date, slot);
  if (invalid) return { ok: false, message: invalid };
  const r = setMealChoice(u.id, date, slot, eating === true);
  revalidateAll();
  return r;
}

/** Student: cancels every meal in a date range (mess leave) and reports the rebate total. */
export async function leaveAction(from: string, to: string): Promise<Result> {
  const u = await requireUser(["student"]);
  const invalid = checkLeave(from, to);
  if (invalid) return { ok: false, message: invalid };
  let count = 0;
  let total = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) {
    for (const s of SLOTS) {
      if (cutoffPassed(d, s)) continue;
      const before = must(
        db().users.find((x) => x.id === u.id),
        "user",
      ).wallet;
      const r = setMealChoice(u.id, d, s, false);
      if (r.ok && !r.message.startsWith("Already")) {
        count++;
        total +=
          must(
            db().users.find((x) => x.id === u.id),
            "user",
          ).wallet - before;
      }
    }
  }
  revalidateAll();
  return { ok: true, message: `Leave applied: ${count} meals cancelled${total ? `, ₹${total} credited` : ""}.` };
}

/** Student: adds money to the wallet (simulated payment). */
export async function topUpAction(amount: number, method: string): Promise<Result> {
  const u = await requireUser(["student"]);
  const invalid = checkTopUp(amount) ?? (["UPI", "Card", "NetBanking"].includes(method) ? null : "Pick a payment method.");
  if (invalid) return { ok: false, message: invalid };
  mutate((d) => {
    const me = must(
      d.users.find((x) => x.id === u.id),
      "user",
    );
    me.wallet += amount;
    d.txns.push({
      id: id("t_"),
      userId: u.id,
      type: "topup",
      amount,
      paid: amount,
      note: `Wallet top-up via ${method}`,
      at: new Date().toISOString(),
      method,
    });
    notify(d, u.id, "Wallet recharged", `₹${amount} added via ${method}. New balance ₹${me.wallet}.`, "wallet");
  });
  revalidateAll();
  return { ok: true, message: `₹${amount} added to your wallet.` };
}

/** Student: buys the monthly all-meals plan from the wallet. */
export async function buyPlanAction(method: string): Promise<Result> {
  const u = await requireUser(["student"]);
  const t = today();
  const monthEnd = addDays(addDays(t.slice(0, 8) + "01", 32).slice(0, 8) + "01", -1);
  const price = db().settings.monthlyPlanPrice;
  mutate((d) => {
    const me = must(
      d.users.find((x) => x.id === u.id),
      "user",
    );
    me.plan = "monthly";
    me.planValidUntil = monthEnd;
    d.txns.push({
      id: id("t_"),
      userId: u.id,
      type: "subscription",
      amount: 0,
      paid: price,
      note: `Monthly plan ${t.slice(0, 7)} (all meals)`,
      at: new Date().toISOString(),
      method,
    });
    notify(d, u.id, "Monthly plan active", `All meals are covered until ${monthEnd}. Cancel before cutoff to earn rebates.`, "wallet");
    audit(d, me.name, "plan.buy", `Monthly plan till ${monthEnd}`);
  });
  revalidateAll();
  return { ok: true, message: `Monthly plan active until ${monthEnd}.` };
}

/** Student: switches back to paying per meal. */
export async function switchToPaygAction(): Promise<Result> {
  const u = await requireUser(["student"]);
  mutate((d) => {
    const me = must(
      d.users.find((x) => x.id === u.id),
      "user",
    );
    me.plan = "payg";
    me.planValidUntil = undefined;
    audit(d, me.name, "plan.switch", "Switched to pay-per-meal");
  });
  revalidateAll();
  return { ok: true, message: "Switched to pay-per-meal. Meals will be charged from your wallet." };
}

/** Student: rates a meal they ate (1–5 stars, optional comment). */
export async function rateMealAction(date: string, slot: Slot, stars: number, comment: string): Promise<Result> {
  const u = await requireUser(["student"]);
  const invalid = checkMealChoice(date, slot) ?? checkRating(stars, String(comment ?? ""));
  if (invalid) return { ok: false, message: invalid };
  const d0 = db();
  if (!d0.scans.some((s) => s.userId === u.id && s.date === date && s.slot === slot))
    return { ok: false, message: "You can only rate meals you actually ate (your pass was scanned)." };
  if (d0.ratings.some((r) => r.userId === u.id && r.date === date && r.slot === slot))
    return { ok: false, message: "You've already rated this meal." };
  const m = must(
    d0.menu.find((x) => x.date === date && x.slot === slot),
    "menu entry",
  );
  mutate((d) => {
    d.ratings.push({
      id: id("r_"),
      userId: u.id,
      date,
      slot,
      dishId: m.dishId,
      stars,
      comment: comment.trim() || undefined,
      at: new Date().toISOString(),
    });
  });
  revalidateAll();
  return { ok: true, message: "Thanks! Your rating goes straight to the kitchen." };
}

/** Student: raises a complaint; it is triaged by priority and escalated if unresolved in 48 h. */
export async function complaintAction(category: ComplaintCategory, title: string, body: string): Promise<Result> {
  const u = await requireUser(["student"]);
  const invalid = checkComplaint(category, String(title ?? ""), String(body ?? ""));
  if (invalid) return { ok: false, message: invalid };
  if (!rateLimit(`complaint:${u.id}`, 5, 60 * 60_000).ok)
    return { ok: false, message: "You've raised 5 complaints in the last hour. Please wait before adding more." };
  // Gemini (or the keyword fallback) rates urgency and drafts a reply for staff before the ticket is saved
  const triage = await triageComplaint(category, title.trim(), body.trim());
  let code = "";
  mutate((d) => {
    code = nextComplaintCode(d);
    const now = new Date().toISOString();
    d.complaints.unshift({
      id: id("c_"),
      code,
      userId: u.id,
      category,
      title: title.trim(),
      body: body.trim(),
      status: "open",
      createdAt: now,
      updatedAt: now,
      remarks: [],
      triage,
    });
    if (triage.safety) {
      // possible health risk: the warden hears about it now, not after the 48-hour escalation
      notify(d, "role:warden", `Food-safety alert ${code}`, `'${title.trim()}': ${triage.summary}`, "complaint");
      notify(d, "role:admin", `Food-safety alert ${code}`, triage.summary, "complaint");
      audit(d, "System", "complaint.safety_alert", `${code} flagged as a possible health risk (${triage.source})`);
    } else notify(d, "role:admin", `New complaint ${code}`, title.trim(), "complaint");
    audit(d, u.name, "complaint.create", `${code} (${triage.priority} priority)`);
  });
  revalidateAll();
  return {
    ok: true,
    message: triage.safety
      ? `Complaint ${code} logged as a possible health risk. The warden has been alerted now. If you feel unwell, please visit the infirmary.`
      : `Complaint ${code} logged. If it isn't solved in 48 h it goes to the warden automatically.`,
  };
}

/** Student: books a prepaid guest meal and gets a one-time guest QR. */
export async function bookGuestAction(guestName: string, date: string, slot: Slot): Promise<Result> {
  const u = await requireUser(["student"]);
  const invalid = checkGuest(String(guestName ?? ""), date, slot, today());
  if (invalid) return { ok: false, message: invalid };
  const r = bookGuest(u, String(guestName), date, slot);
  revalidateAll();
  return r;
}

/** Student: cancels a guest booking before the cutoff and refunds it once. */
export async function cancelGuestAction(passId: string): Promise<Result> {
  const u = await requireUser(["student"]);
  const r = cancelGuest(u, String(passId ?? ""));
  revalidateAll();
  return r;
}

/** Student: disputes a meal charge; staff can uphold it and refund the wallet. */
export async function disputeAction(txnId: string, reason: string): Promise<Result> {
  const u = await requireUser(["student"]);
  const r = raiseDispute(u.id, txnId, reason);
  revalidateAll();
  return r;
}
