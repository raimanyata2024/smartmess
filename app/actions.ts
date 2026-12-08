"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { redirect } from "next/navigation";
import { db, mutate, resetDb } from "@/lib/db";
import { clearSession, currentUser, homeFor, requireUser, setSession } from "@/lib/auth";
import { hashPassword, id, verifyPassword } from "@/lib/crypto";
import {
  audit, cutoffPassed, nextComplaintCode, notify, passToken, performScan, raiseDispute, setMealChoice,
} from "@/lib/logic";
import { addDays, today } from "@/lib/time";
import { allPhotos, bookGuest, buildWeeklyReport, cancelGuest, triageComplaint } from "@/lib/logic";
import { matchPhoto, tagsFromName } from "@/lib/image-library";
import { DATA_DIR, fillMissingPhotos } from "@/lib/db";
import fs from "fs";
import path from "path";
import type { ComplaintCategory, ComplaintStatus, Expense, Slot } from "@/lib/types";
import { SLOTS } from "@/lib/types";
import { checkBroadcast, checkComplaint, checkComplaintUpdate, checkStockMove, checkExpense, checkFoodRecord, checkGuest, checkLeave, checkMealChoice, checkRating, checkRegistration, checkTopUp, parseSettings } from "@/lib/validate";

type Result = { ok: boolean; message: string };

const revalidateAll = () => revalidatePath("/", "layout");

async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? h.get("x-real-ip") ?? "local").split(",")[0].trim();
}

/* ───────── auth ───────── */

export async function loginAction(_: unknown, form: FormData): Promise<Result> {
  const email = String(form.get("email") || "").trim().toLowerCase().slice(0, 120);
  const password = String(form.get("password") || "").slice(0, 128);
  // 5 attempts per email and 20 per IP every 10 minutes stops password guessing
  const ip = await clientIp();
  const byEmail = rateLimit(`login:${email}`, 5, 10 * 60_000);
  const byIp = rateLimit(`login-ip:${ip}`, 20, 10 * 60_000);
  if (!byEmail.ok || !byIp.ok) {
    const wait = Math.max(byEmail.ok ? 0 : byEmail.retryAfterSec, byIp.ok ? 0 : byIp.retryAfterSec);
    return { ok: false, message: `Too many attempts. Try again in ${Math.ceil(wait / 60)} min.` };
  }
  const u = db().users.find((x) => x.email === email);
  if (!u || !verifyPassword(password, u.passwordHash)) return { ok: false, message: "Invalid email or password." };
  resetRateLimit(`login:${email}`);
  await setSession(u.id);
  redirect(homeFor(u.role));
}

const DEMO: Record<string, string> = {
  student: "u_s01",
  subscriber: "u_s02",
  admin: "u_admin",
  warden: "u_warden",
};

export async function demoLoginAction(kind: string) {
  const uid = DEMO[kind];
  const u = db().users.find((x) => x.id === uid);
  if (!u) return;
  await setSession(u.id);
  redirect(homeFor(u.role));
}

export async function registerAction(_: unknown, form: FormData): Promise<Result> {
  const name = String(form.get("name") || "").trim();
  const email = String(form.get("email") || "").trim().toLowerCase();
  const password = String(form.get("password") || "");
  const rollNo = String(form.get("rollNo") || "").trim();
  const hostel = String(form.get("hostel") || "").trim();
  const room = String(form.get("room") || "").trim();
  const plan = form.get("plan") === "monthly" ? "monthly" : "payg";
  const invalid = checkRegistration({ name, email, password, rollNo });
  if (invalid) return { ok: false, message: invalid };
  if (!rateLimit(`register:${await clientIp()}`, 5, 60 * 60_000).ok) return { ok: false, message: "Too many sign-ups from this network. Try again later." };
  if (db().users.some((u) => u.email === email)) return { ok: false, message: "An account with this email already exists." };
  if (db().users.some((u) => u.rollNo === rollNo)) return { ok: false, message: "This roll number is already registered." };
  const uid = id("u_");
  mutate((d) => {
    d.users.push({
      id: uid, name, email, passwordHash: hashPassword(password), role: "student", rollNo, hostel, room,
      plan, wallet: 0, qrSecret: id(), diet: "veg", createdAt: new Date().toISOString(),
    });
    notify(d, uid, "Welcome to SmartMess 👋", plan === "monthly" ? "Buy your monthly plan from Payments to start eating." : "Top up your wallet from Payments — each meal is charged when your pass is scanned.", "system");
    audit(d, name, "user.register", `${rollNo} registered (${plan})`);
  });
  await setSession(uid);
  redirect("/student/dashboard");
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}

/* ───────── student ───────── */

export async function getPassTokenAction() {
  const u = await requireUser(["student"]);
  return passToken(u);
}

export async function setMealAction(date: string, slot: Slot, eating: boolean): Promise<Result> {
  const u = await requireUser(["student"]);
  const invalid = checkMealChoice(date, slot);
  if (invalid) return { ok: false, message: invalid };
  const r = setMealChoice(u.id, date, slot, eating === true);
  revalidateAll();
  return r;
}

export async function leaveAction(from: string, to: string): Promise<Result> {
  const u = await requireUser(["student"]);
  const invalid = checkLeave(from, to);
  if (invalid) return { ok: false, message: invalid };
  let count = 0;
  let total = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) {
    for (const s of SLOTS) {
      if (cutoffPassed(d, s)) continue;
      const before = db().users.find((x) => x.id === u.id)!.wallet;
      const r = setMealChoice(u.id, d, s, false);
      if (r.ok && !r.message.startsWith("Already")) {
        count++;
        total += db().users.find((x) => x.id === u.id)!.wallet - before;
      }
    }
  }
  revalidateAll();
  return { ok: true, message: `Leave applied: ${count} meals cancelled${total ? `, ₹${total} credited` : ""}.` };
}

export async function topUpAction(amount: number, method: string): Promise<Result> {
  const u = await requireUser(["student"]);
  const invalid = checkTopUp(amount) ?? (["UPI", "Card", "NetBanking"].includes(method) ? null : "Pick a payment method.");
  if (invalid) return { ok: false, message: invalid };
  mutate((d) => {
    const me = d.users.find((x) => x.id === u.id)!;
    me.wallet += amount;
    d.txns.push({ id: id("t_"), userId: u.id, type: "topup", amount, paid: amount, note: `Wallet top-up via ${method}`, at: new Date().toISOString(), method });
    notify(d, u.id, "Wallet recharged", `₹${amount} added via ${method}. New balance ₹${me.wallet}.`, "wallet");
  });
  revalidateAll();
  return { ok: true, message: `₹${amount} added to your wallet.` };
}

export async function buyPlanAction(method: string): Promise<Result> {
  const u = await requireUser(["student"]);
  const t = today();
  const monthEnd = addDays(addDays(t.slice(0, 8) + "01", 32).slice(0, 8) + "01", -1);
  const price = db().settings.monthlyPlanPrice;
  mutate((d) => {
    const me = d.users.find((x) => x.id === u.id)!;
    me.plan = "monthly";
    me.planValidUntil = monthEnd;
    d.txns.push({ id: id("t_"), userId: u.id, type: "subscription", amount: 0, paid: price, note: `Monthly plan ${t.slice(0, 7)} (all meals)`, at: new Date().toISOString(), method });
    notify(d, u.id, "Monthly plan active", `All meals are covered until ${monthEnd}. Cancel before cutoff to earn rebates.`, "wallet");
    audit(d, me.name, "plan.buy", `Monthly plan till ${monthEnd}`);
  });
  revalidateAll();
  return { ok: true, message: `Monthly plan active until ${monthEnd}.` };
}

export async function switchToPaygAction(): Promise<Result> {
  const u = await requireUser(["student"]);
  mutate((d) => {
    const me = d.users.find((x) => x.id === u.id)!;
    me.plan = "payg";
    me.planValidUntil = undefined;
    audit(d, me.name, "plan.switch", "Switched to pay-per-meal");
  });
  revalidateAll();
  return { ok: true, message: "Switched to pay-per-meal. Meals will be charged from your wallet." };
}

export async function rateMealAction(date: string, slot: Slot, stars: number, comment: string): Promise<Result> {
  const u = await requireUser(["student"]);
  const invalid = checkMealChoice(date, slot) ?? checkRating(stars, String(comment ?? ""));
  if (invalid) return { ok: false, message: invalid };
  const d0 = db();
  if (!d0.scans.some((s) => s.userId === u.id && s.date === date && s.slot === slot))
    return { ok: false, message: "You can only rate meals you actually ate (your pass was scanned)." };
  if (d0.ratings.some((r) => r.userId === u.id && r.date === date && r.slot === slot))
    return { ok: false, message: "You've already rated this meal." };
  const m = d0.menu.find((x) => x.date === date && x.slot === slot)!;
  mutate((d) => {
    d.ratings.push({ id: id("r_"), userId: u.id, date, slot, dishId: m.dishId, stars, comment: comment.trim() || undefined, at: new Date().toISOString() });
  });
  revalidateAll();
  return { ok: true, message: "Thanks! Your rating goes straight to the kitchen." };
}

export async function complaintAction(category: ComplaintCategory, title: string, body: string): Promise<Result> {
  const u = await requireUser(["student"]);
  const invalid = checkComplaint(category, String(title ?? ""), String(body ?? ""));
  if (invalid) return { ok: false, message: invalid };
  if (!rateLimit(`complaint:${u.id}`, 5, 60 * 60_000).ok) return { ok: false, message: "You've raised 5 complaints in the last hour. Please wait before adding more." };
  // Gemini (or the keyword fallback) rates urgency and drafts a reply for staff before the ticket is saved
  const triage = await triageComplaint(category, title.trim(), body.trim());
  let code = "";
  mutate((d) => {
    code = nextComplaintCode(d);
    const now = new Date().toISOString();
    d.complaints.unshift({ id: id("c_"), code, userId: u.id, category, title: title.trim(), body: body.trim(), status: "open", createdAt: now, updatedAt: now, remarks: [], triage });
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

export async function bookGuestAction(guestName: string, date: string, slot: Slot): Promise<Result> {
  const u = await requireUser(["student"]);
  const invalid = checkGuest(String(guestName ?? ""), date, slot, today());
  if (invalid) return { ok: false, message: invalid };
  const r = bookGuest(u, String(guestName), date, slot);
  revalidateAll();
  return r;
}

export async function cancelGuestAction(passId: string): Promise<Result> {
  const u = await requireUser(["student"]);
  const r = cancelGuest(u, String(passId ?? ""));
  revalidateAll();
  return r;
}

export async function disputeAction(txnId: string, reason: string): Promise<Result> {
  const u = await requireUser(["student"]);
  const r = raiseDispute(u.id, txnId, reason);
  revalidateAll();
  return r;
}

export async function markNotificationsReadAction() {
  const u = await requireUser();
  mutate((d) => {
    d.notifications.forEach((n) => {
      if ((n.userId === u.id || n.userId === "all" || n.userId === `role:${u.role}`) && !n.readBy.includes(u.id)) n.readBy.push(u.id);
    });
  });
  revalidateAll();
}

export async function updateProfileAction(_: unknown, form: FormData): Promise<Result> {
  const u = await requireUser();
  mutate((d) => {
    const me = d.users.find((x) => x.id === u.id)!;
    me.name = String(form.get("name") || me.name).trim();
    me.phone = String(form.get("phone") || "").trim() || undefined;
    me.room = String(form.get("room") || me.room || "").trim();
    me.hostel = String(form.get("hostel") || me.hostel || "").trim();
    me.diet = form.get("diet") === "nonveg" ? "nonveg" : "veg";
  });
  revalidateAll();
  return { ok: true, message: "Profile updated." };
}

export async function changePasswordAction(_: unknown, form: FormData): Promise<Result> {
  const u = await requireUser();
  const cur = String(form.get("current") || "");
  const next = String(form.get("next") || "");
  if (!verifyPassword(cur, u.passwordHash)) return { ok: false, message: "Current password is wrong." };
  if (next.length < 6 || next.length > 128) return { ok: false, message: "New password must be 6–128 characters." };
  mutate((d) => {
    const me = d.users.find((x) => x.id === u.id)!;
    me.passwordHash = hashPassword(next);
    me.sessionVersion = (me.sessionVersion ?? 0) + 1; // signs out every other device
    audit(d, me.name, "auth.password_change", "Password changed; other sessions signed out");
  });
  await setSession(u.id); // keep this device signed in with the new version
  return { ok: true, message: "Password changed. Other devices have been signed out." };
}

/** Regenerates the student's QR secret: any pass shown on another device stops working instantly. */
export async function rotateQrSecretAction(): Promise<Result> {
  const u = await requireUser(["student"]);
  mutate((d) => {
    d.users.find((x) => x.id === u.id)!.qrSecret = id();
    audit(d, u.name, "pass.revoke", "Meal pass secret regenerated");
  });
  return { ok: true, message: "Pass reset — any other device showing your pass is now invalid." };
}

/* ───────── admin / warden ───────── */

export async function scanAction(token: string, gate: string, slot?: Slot) {
  const u = await requireUser(["admin"]);
  const r = performScan(token, u.name, gate, slot);
  revalidatePath("/admin", "layout");
  return r;
}

export async function updateComplaintAction(complaintId: string, status: ComplaintStatus, remark: string, refund: boolean): Promise<Result> {
  const u = await requireUser(["admin", "warden"]);
  const invalid = checkComplaintUpdate(status, String(remark ?? ""));
  if (invalid) return { ok: false, message: invalid };
  const r = mutate((d) => {
    const c = d.complaints.find((x) => x.id === complaintId);
    if (!c) return { ok: false, message: "Complaint not found." };
    const now = new Date().toISOString();
    if (remark.trim()) c.remarks.push({ by: u.name, role: u.role, text: remark.trim(), at: now });
    let refundMsg = "";
    if (refund && c.category === "billing_dispute" && !c.refunded) {
      const scan = d.scans.find((s) => s.id === c.scanId);
      if (scan && scan.charge > 0) {
        const student = d.users.find((x) => x.id === c.userId)!;
        student.wallet += scan.charge;
        c.refunded = scan.charge;
        d.txns.push({ id: id("t_"), userId: c.userId, type: "dispute_refund", amount: scan.charge, note: `Dispute ${c.code} upheld — refund`, at: now, scanId: scan.id });
        refundMsg = ` ₹${scan.charge} refunded.`;
        audit(d, u.name, "dispute.refund", `${c.code}: ₹${scan.charge} to ${student.name}`);
      }
    }
    c.status = status;
    c.updatedAt = now;
    if (status === "resolved") c.resolvedAt = now;
    notify(d, c.userId, `Complaint ${c.code}: ${status.replace("_", " ")}`, (remark.trim() || "Status updated.") + refundMsg, "complaint");
    audit(d, u.name, "complaint.update", `${c.code} → ${status}`);
    return { ok: true, message: `${c.code} updated.${refundMsg}` };
  });
  revalidateAll();
  return r;
}

export async function setMenuAction(date: string, slot: Slot, dishId: string, special: boolean): Promise<Result> {
  const u = await requireUser(["admin"]);
  const invalid = checkMealChoice(date, slot) ?? (db().dishes.some((x) => x.id === dishId) ? null : "Unknown dish.");
  if (invalid) return { ok: false, message: invalid };
  mutate((d) => {
    const m = d.menu.find((x) => x.date === date && x.slot === slot);
    if (m) {
      m.dishId = dishId;
      m.special = special === true;
    } else d.menu.push({ id: id("m_"), date, slot, dishId, special: special === true });
    const dish = d.dishes.find((x) => x.id === dishId)!;
    notify(d, "all", "Menu updated", `${slot[0].toUpperCase() + slot.slice(1)} on ${date}: ${dish.name}`, "menu");
    audit(d, u.name, "menu.update", `${date} ${slot} → ${dish.name}`);
  });
  revalidateAll();
  return { ok: true, message: "Menu saved and students notified." };
}

export async function addDishAction(_: unknown, form: FormData): Promise<Result> {
  const u = await requireUser(["admin"]);
  const name = String(form.get("name") || "").trim();
  if (!name) return { ok: false, message: "Dish name is required." };
  // explicit pick from the gallery wins; otherwise auto-match a library photo by name
  const picked = String(form.get("image") || "");
  const known = allPhotos().some((p) => p.url === picked);
  const image = (known ? picked : undefined) ?? matchPhoto(name, allPhotos())?.url;
  mutate((d) => {
    d.dishes.push({
      id: id("dish_"), name, description: String(form.get("description") || "").trim(),
      veg: form.get("veg") !== "nonveg", kcal: Number(form.get("kcal") || 0), protein: Number(form.get("protein") || 0),
      emoji: String(form.get("emoji") || "🍽️").trim() || "🍽️", image, ingredients: [],
    });
    audit(d, u.name, "dish.create", `${name}${image ? ` (photo ${image})` : ""}`);
  });
  revalidateAll();
  return { ok: true, message: image ? `${name} added with a matching photo.` : `${name} added — no matching photo, upload one from the dish library.` };
}

export async function setDishImageAction(dishId: string, url: string | null): Promise<Result> {
  const u = await requireUser(["admin"]);
  if (url && !allPhotos().some((p) => p.url === url)) return { ok: false, message: "Unknown photo." };
  const r = mutate((d) => {
    const dish = d.dishes.find((x) => x.id === dishId);
    if (!dish) return { ok: false, message: "Dish not found." };
    dish.image = url ?? undefined;
    audit(d, u.name, "dish.photo", `${dish.name} → ${url ?? "emoji"}`);
    return { ok: true, message: url ? `Photo updated for ${dish.name}.` : `${dish.name} now shows its emoji.` };
  });
  revalidateAll();
  return r;
}

const MAX_UPLOAD = 3 * 1024 * 1024;
const MIME_EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Saves a new photo into the library (and optionally onto a dish). Future dishes with similar names get it automatically. */
export async function uploadPhotoAction(form: FormData): Promise<Result> {
  const u = await requireUser(["admin"]);
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { ok: false, message: "Choose an image file." };
  const ext = MIME_EXT[file.type];
  if (!ext) return { ok: false, message: "Use a JPG, PNG or WebP image." };
  if (file.size > MAX_UPLOAD) return { ok: false, message: "Image must be under 3 MB." };
  const label = String(form.get("label") || "").trim() || file.name.replace(/\.[^.]+$/, "");
  const dishId = String(form.get("dishId") || "");
  const dir = path.join(DATA_DIR, "uploads");
  fs.mkdirSync(dir, { recursive: true });
  const fname = `${id("p_")}.${ext}`;
  fs.writeFileSync(path.join(dir, fname), Buffer.from(await file.arrayBuffer()));
  const url = `/api/uploads/${fname}`;
  mutate((d) => {
    (d.photos ||= []).unshift({ url, label, tags: tagsFromName(label), source: "upload" });
    const dish = dishId ? d.dishes.find((x) => x.id === dishId) : undefined;
    if (dish) dish.image = url;
    fillMissingPhotos(d); // dishes that had no photo may match the new upload
    audit(d, u.name, "photo.upload", `${label}${dish ? ` → ${dish.name}` : ""}`);
  });
  revalidateAll();
  return { ok: true, message: `Photo “${label}” added to the library.` };
}

export async function foodRecordAction(date: string, slot: Slot, preparedKg: number, leftoverKg: number): Promise<Result> {
  const u = await requireUser(["admin"]);
  const invalid = checkFoodRecord(date, slot, preparedKg, leftoverKg);
  if (invalid) return { ok: false, message: invalid };
  mutate((d) => {
    const served = d.scans.filter((s) => s.date === date && s.slot === slot).length;
    const ex = d.foodRecords.find((f) => f.date === date && f.slot === slot);
    if (ex) Object.assign(ex, { preparedKg, leftoverKg, served });
    else d.foodRecords.push({ id: id("f_"), date, slot, preparedKg, leftoverKg, served });
    audit(d, u.name, "food.record", `${date} ${slot}: ${preparedKg}kg prepared, ${leftoverKg}kg left`);
  });
  revalidateAll();
  return { ok: true, message: `Logged. Wastage ${((leftoverKg / preparedKg) * 100).toFixed(1)}%.` };
}

export async function stockAction(itemId: string, delta: number, reason: "purchase" | "consumed" | "wasted" | "adjust", note: string): Promise<Result> {
  const u = await requireUser(["admin"]);
  const invalid = checkStockMove(delta, reason, String(note ?? ""));
  if (invalid) return { ok: false, message: invalid };
  const r = mutate((d) => {
    const it = d.inventory.find((x) => x.id === itemId);
    if (!it) return { ok: false, message: "Item not found." };
    const signed = reason === "purchase" ? Math.abs(delta) : reason === "adjust" ? delta : -Math.abs(delta);
    if (it.qty + signed < 0) return { ok: false, message: `Only ${it.qty} ${it.unit} in stock.` };
    it.qty = +(it.qty + signed).toFixed(2);
    const cost = reason === "purchase" ? Math.round(Math.abs(delta) * it.costPerUnit) : 0;
    d.stockMoves.unshift({ id: id("sm_"), itemId, delta: signed, reason, cost, at: new Date().toISOString(), note });
    if (cost) d.expenses.push({ id: id("e_"), date: today(), category: "groceries", amount: cost, note: `${it.name} ×${Math.abs(delta)} ${it.unit}` });
    if (it.qty < it.minQty) notify(d, "role:admin", `Low stock: ${it.name}`, `${it.qty} ${it.unit} left (minimum ${it.minQty}).`, "system");
    audit(d, u.name, `stock.${reason}`, `${it.name} ${signed > 0 ? "+" : ""}${signed} ${it.unit}`);
    return { ok: true, message: `${it.name}: ${it.qty} ${it.unit} in stock.` };
  });
  revalidateAll();
  return r;
}

export async function addInventoryItemAction(_: unknown, form: FormData): Promise<Result> {
  const u = await requireUser(["admin"]);
  const name = String(form.get("name") || "").trim();
  if (!name) return { ok: false, message: "Name is required." };
  mutate((d) => {
    d.inventory.push({
      id: id("inv_"), name, unit: (String(form.get("unit")) as "kg" | "L" | "pcs") || "kg",
      qty: Number(form.get("qty") || 0), minQty: Number(form.get("minQty") || 0),
      costPerUnit: Number(form.get("cost") || 0), category: String(form.get("category") || "Other"),
    });
    audit(d, u.name, "stock.create", name);
  });
  revalidateAll();
  return { ok: true, message: `${name} added.` };
}

export async function expenseAction(category: Expense["category"], amount: number, note: string, date: string): Promise<Result> {
  const u = await requireUser(["admin"]);
  const invalid = checkExpense(category, amount, String(note ?? ""), String(date ?? ""));
  if (invalid) return { ok: false, message: invalid };
  mutate((d) => {
    d.expenses.push({ id: id("e_"), date: date || today(), category, amount, note });
    audit(d, u.name, "expense.add", `${category} ₹${amount} — ${note}`);
  });
  revalidateAll();
  return { ok: true, message: "Expense recorded." };
}

export async function settingsAction(_: unknown, form: FormData): Promise<Result> {
  const u = await requireUser(["admin"]);
  const parsed = parseSettings((k) => String(form.get(k) ?? ""), db().settings);
  if (!parsed.ok) return { ok: false, message: parsed.message };
  mutate((d) => {
    d.settings = parsed.value;
    audit(d, u.name, "settings.update", "Mess settings updated");
  });
  revalidateAll();
  return { ok: true, message: "Settings saved." };
}

export async function broadcastAction(title: string, body: string): Promise<Result> {
  const u = await requireUser(["admin", "warden"]);
  const invalid = checkBroadcast(String(title ?? ""), String(body ?? ""));
  if (invalid) return { ok: false, message: invalid };
  mutate((d) => {
    notify(d, "all", title.trim(), body.trim(), "system");
    audit(d, u.name, "notify.broadcast", title.trim());
  });
  revalidateAll();
  return { ok: true, message: "Announcement sent to all students." };
}

/** Writes this week's mess report (Gemini, or a template from the same numbers) and keeps the last 8. */
export async function weeklyReportAction(): Promise<Result> {
  const u = await requireUser(["admin", "warden"]);
  if (!rateLimit(`report:${u.id}`, 6, 60 * 60_000).ok) return { ok: false, message: "You've generated 6 reports in the last hour. Try again later." };
  const report = await buildWeeklyReport(u.name);
  mutate((d) => {
    d.reports = [report, ...(d.reports ?? [])].slice(0, 8);
    audit(d, u.name, "report.generate", `Weekly report for week ending ${report.weekEnding} (${report.source})`);
  });
  revalidateAll();
  return { ok: true, message: report.source === "gemini" ? "Weekly report written by Gemini from this week's data." : "Weekly report generated from this week's data." };
}

export async function resetDemoAction(): Promise<Result> {
  await requireUser(["admin"]);
  resetDb();
  revalidateAll();
  return { ok: true, message: "Demo data reset." };
}

export async function whoAmI() {
  const u = await currentUser();
  return u ? { name: u.name, role: u.role } : null;
}
