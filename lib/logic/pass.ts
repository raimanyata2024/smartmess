/** Rotating signed QR pass and the scan decision at the counter. */
import { db, mutate } from "../db";
import { hmac, id, safeEqual, APP_SECRET } from "../crypto";
import { today } from "../time";
import type { Scan, Slot, User } from "../types";
import { audit, dishById, hasEaten } from "./core";
import { hasActivePlan, slotAt } from "./meals";
import { scanGuest } from "./guests";
import { must } from "../utils";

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

/** Checks a pass token's signature and time window; accepts the current and previous window only. */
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
  /** shown instead of the charge line, e.g. for prepaid guest meals */
  note?: string;
}

/** Validates a pass at the gate and records the meal, charge and audit entry; blocks duplicates. */
export function performScan(token: string, adminName: string, gate: string, slotOverride?: Slot): ScanResult {
  if (token.trim().startsWith("SMG.")) return scanGuest(token, adminName, gate, slotOverride);
  const v = verifyToken(token);
  if (!v.ok) return { ok: false, reason: v.reason };
  const slot = slotOverride || slotAt();
  if (!slot) return { ok: false, reason: "No meal is being served right now." };
  const date = today();
  return mutate((d) => {
    const u = must(
      d.users.find((x) => x.id === v.user.id),
      "user",
    );
    const student = { name: u.name, rollNo: u.rollNo, hostel: u.hostel, room: u.room, plan: u.plan, wallet: u.wallet };
    if (hasEaten(u.id, date, slot)) {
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
    const scan: Scan = {
      id: id("sc_"),
      userId: u.id,
      date,
      slot,
      at: new Date().toISOString(),
      charge: planCovers ? 0 : price,
      mode: planCovers ? "plan" : "wallet",
      scannedBy: adminName,
      gate,
    };
    if (!planCovers) {
      const t = {
        id: id("t_"),
        userId: u.id,
        type: "meal" as const,
        amount: -price,
        note: `${slot[0].toUpperCase() + slot.slice(1)} — ${dish?.name ?? "Meal"}`,
        at: scan.at,
        scanId: scan.id,
      };
      d.txns.push(t);
      scan.txnId = t.id;
      u.wallet -= price;
    }
    d.scans.push(scan);
    return { ok: true, student: { ...student, wallet: u.wallet }, charge: scan.charge, slot, scanId: scan.id };
  });
}
