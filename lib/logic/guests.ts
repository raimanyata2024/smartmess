/**
 * Guest meals: a student books a prepaid meal for a visitor before the cutoff, so the kitchen
 * cooks for them. The guest shows a signed, single-use QR at the gate.
 */
import { db, mutate } from "../db";
import { APP_SECRET, hmac, id, safeEqual } from "../crypto";
import { today } from "../time";
import type { GuestPass, Slot, User } from "../types";
import { audit, notify } from "./core";
import { cutoffPassed, slotAt } from "./meals";
import type { ScanResult } from "./pass";
import { must } from "../utils";

/** Most guests one student can bring to a single meal. */
export const MAX_GUESTS_PER_MEAL = 3;
type R = { ok: boolean; message: string };

const sig = (p: Pick<GuestPass, "id" | "date" | "slot">) => hmac(`guest:${p.id}:${p.date}:${p.slot}`, APP_SECRET).slice(0, 16);

/** Token inside the guest's QR. Static (the guest may not have the app) but signed and single use. */
export const guestToken = (p: GuestPass) => `SMG.${p.id}.${sig(p)}`;

/** A student's guest bookings, newest first. */
export function guestPassesOf(hostId: string) {
  return (db().guestPasses ?? []).filter((g) => g.hostId === hostId).sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot));
}

/** Books a prepaid guest meal: charges the wallet and raises the cooking count. */
export function bookGuest(host: User, guestName: string, date: string, slot: Slot): R {
  if (cutoffPassed(date, slot))
    return { ok: false, message: `Booking for ${slot} on this day closed at the cutoff — the kitchen has already planned quantities.` };
  return mutate((d) => {
    const me = must(
      d.users.find((u) => u.id === host.id),
      "user",
    );
    const passes = (d.guestPasses ??= []);
    const sameMeal = passes.filter((g) => g.hostId === me.id && g.date === date && g.slot === slot && g.status === "booked");
    if (sameMeal.length >= MAX_GUESTS_PER_MEAL)
      return { ok: false, message: `You can bring at most ${MAX_GUESTS_PER_MEAL} guests to one meal.` };
    const price = d.settings.mealPrices[slot];
    if (me.wallet < price) return { ok: false, message: `A guest ${slot} costs ₹${price}; your wallet has ₹${me.wallet}. Top up first.` };
    const now = new Date().toISOString();
    const pass: GuestPass = {
      id: id("g_"),
      hostId: me.id,
      guestName: guestName.trim(),
      date,
      slot,
      price,
      status: "booked",
      createdAt: now,
    };
    const t = {
      id: id("t_"),
      userId: me.id,
      type: "guest_meal" as const,
      amount: -price,
      note: `Guest ${slot} for ${pass.guestName} (${date})`,
      at: now,
    };
    me.wallet -= price;
    pass.txnId = t.id;
    d.txns.push(t);
    passes.push(pass);
    audit(d, me.name, "guest.book", `${pass.guestName} — ${slot} on ${date} (₹${price})`);
    return { ok: true, message: `Guest pass booked for ${pass.guestName}. ₹${price} paid from your wallet.` };
  });
}

/** Cancels a guest booking before the cutoff and refunds it once. */
export function cancelGuest(host: User, passId: string): R {
  return mutate((d) => {
    const p = (d.guestPasses ?? []).find((g) => g.id === passId && g.hostId === host.id);
    if (!p || p.status !== "booked") return { ok: false, message: "This guest pass can't be cancelled." };
    if (cutoffPassed(p.date, p.slot)) return { ok: false, message: "The cutoff has passed — the meal was already cooked for your guest." };
    const me = must(
      d.users.find((u) => u.id === host.id),
      "user",
    );
    p.status = "cancelled";
    me.wallet += p.price;
    d.txns.push({
      id: id("t_"),
      userId: me.id,
      type: "guest_refund",
      amount: p.price,
      note: `Guest pass for ${p.guestName} cancelled`,
      at: new Date().toISOString(),
    });
    audit(d, me.name, "guest.cancel", `${p.guestName} — ${p.slot} on ${p.date}, ₹${p.price} refunded`);
    return { ok: true, message: `Cancelled. ₹${p.price} is back in your wallet.` };
  });
}

/** Gate check for a guest QR: right day, right meal, not used before. */
export function scanGuest(token: string, adminName: string, gate: string, slotOverride?: Slot): ScanResult {
  const [prefix, passId, s] = token.trim().split(".");
  if (prefix !== "SMG" || !passId || !s) return { ok: false, reason: "Not a SmartMess guest pass." };
  const slot = slotOverride || slotAt();
  if (!slot) return { ok: false, reason: "No meal is being served right now." };
  return mutate((d) => {
    const p = (d.guestPasses ?? []).find((g) => g.id === passId);
    if (!p || !safeEqual(s, sig(p))) return { ok: false, reason: "Invalid guest pass — it may have been edited." };
    const host = must(
      d.users.find((u) => u.id === p.hostId),
      "user",
    );
    const who = {
      name: `${p.guestName} (guest)`,
      rollNo: `Guest of ${host.name}`,
      hostel: host.hostel,
      room: host.room,
      plan: "guest",
      wallet: host.wallet,
    };
    if (p.status === "cancelled") return { ok: false, reason: "This guest pass was cancelled and refunded.", student: who, slot };
    if (p.status === "used") return { ok: false, reason: "This guest pass has already been used.", student: who, slot };
    if (p.date !== today() || p.slot !== slot) return { ok: false, reason: `This pass is for ${p.slot} on ${p.date}.`, student: who, slot };
    p.status = "used";
    p.usedAt = new Date().toISOString();
    audit(d, adminName, "guest.scan", `${p.guestName} (guest of ${host.name}) — ${slot} at ${gate}`);
    notify(d, host.id, "Your guest has checked in", `${p.guestName} was let in for ${slot}.`, "meal");
    return { ok: true, student: who, charge: 0, slot, note: `Prepaid guest meal (₹${p.price} paid by ${host.name})` };
  });
}
