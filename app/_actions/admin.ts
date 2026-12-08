"use server";
/** Staff actions (admin / warden): scanning, complaints, menu, photos, kitchen records, stock, expenses, settings, reports. */

import fs from "fs";
import path from "path";
import { revalidatePath } from "next/cache";
import { rateLimit } from "@/lib/rate-limit";
import { db, mutate, resetDb, DATA_DIR, fillMissingPhotos } from "@/lib/db";
import { currentUser, requireUser } from "@/lib/auth";
import { id } from "@/lib/crypto";
import { audit, notify, performScan, allPhotos, buildWeeklyReport } from "@/lib/logic";
import { today } from "@/lib/time";
import { matchPhoto, tagsFromName } from "@/lib/image-library";
import type { ComplaintStatus, Expense, Slot } from "@/lib/types";
import {
  checkBroadcast,
  checkComplaintUpdate,
  checkStockMove,
  checkExpense,
  checkFoodRecord,
  checkMealChoice,
  parseSettings,
} from "@/lib/validate";
import { must } from "@/lib/utils";
import { revalidateAll } from "./shared";
import type { Result } from "./shared";

/** Admin: verifies a student or guest QR at the gate, records the meal and charges the wallet if needed. */
export async function scanAction(token: string, gate: string, slot?: Slot) {
  const u = await requireUser(["admin"]);
  const r = performScan(token, u.name, gate, slot);
  revalidatePath("/admin", "layout");
  return r;
}

/** Admin or warden: changes a complaint's status, adds a remark and, for upheld disputes, refunds the charge. */
export async function updateComplaintAction(
  complaintId: string,
  status: ComplaintStatus,
  remark: string,
  refund: boolean,
): Promise<Result> {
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
        const student = must(
          d.users.find((x) => x.id === c.userId),
          "user",
        );
        student.wallet += scan.charge;
        c.refunded = scan.charge;
        d.txns.push({
          id: id("t_"),
          userId: c.userId,
          type: "dispute_refund",
          amount: scan.charge,
          note: `Dispute ${c.code} upheld — refund`,
          at: now,
          scanId: scan.id,
        });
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

/** Admin: sets the dish (and chef's-special flag) for one meal on one day. */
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
    const dish = must(
      d.dishes.find((x) => x.id === dishId),
      "dish",
    );
    notify(d, "all", "Menu updated", `${slot[0].toUpperCase() + slot.slice(1)} on ${date}: ${dish.name}`, "menu");
    audit(d, u.name, "menu.update", `${date} ${slot} → ${dish.name}`);
  });
  revalidateAll();
  return { ok: true, message: "Menu saved and students notified." };
}

/** Admin: adds a new dish to the menu library from the dish form. */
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
      id: id("dish_"),
      name,
      description: String(form.get("description") || "").trim(),
      veg: form.get("veg") !== "nonveg",
      kcal: Number(form.get("kcal") || 0),
      protein: Number(form.get("protein") || 0),
      emoji: String(form.get("emoji") || "🍽️").trim() || "🍽️",
      image,
      ingredients: [],
    });
    audit(d, u.name, "dish.create", `${name}${image ? ` (photo ${image})` : ""}`);
  });
  revalidateAll();
  return {
    ok: true,
    message: image ? `${name} added with a matching photo.` : `${name} added — no matching photo, upload one from the dish library.`,
  };
}

/** Admin: sets the photo shown for a dish. */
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

/** Admin: logs how much food was cooked and left over for one meal. */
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

/** Admin: records a stock movement (purchase, use, waste or correction) for an inventory item. */
export async function stockAction(
  itemId: string,
  delta: number,
  reason: "purchase" | "consumed" | "wasted" | "adjust",
  note: string,
): Promise<Result> {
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
    if (cost)
      d.expenses.push({
        id: id("e_"),
        date: today(),
        category: "groceries",
        amount: cost,
        note: `${it.name} ×${Math.abs(delta)} ${it.unit}`,
      });
    if (it.qty < it.minQty) notify(d, "role:admin", `Low stock: ${it.name}`, `${it.qty} ${it.unit} left (minimum ${it.minQty}).`, "system");
    audit(d, u.name, `stock.${reason}`, `${it.name} ${signed > 0 ? "+" : ""}${signed} ${it.unit}`);
    return { ok: true, message: `${it.name}: ${it.qty} ${it.unit} in stock.` };
  });
  revalidateAll();
  return r;
}

/** Admin: adds a new item to inventory from the item form. */
export async function addInventoryItemAction(_: unknown, form: FormData): Promise<Result> {
  const u = await requireUser(["admin"]);
  const name = String(form.get("name") || "").trim();
  if (!name) return { ok: false, message: "Name is required." };
  mutate((d) => {
    d.inventory.push({
      id: id("inv_"),
      name,
      unit: (String(form.get("unit")) as "kg" | "L" | "pcs") || "kg",
      qty: Number(form.get("qty") || 0),
      minQty: Number(form.get("minQty") || 0),
      costPerUnit: Number(form.get("cost") || 0),
      category: String(form.get("category") || "Other"),
    });
    audit(d, u.name, "stock.create", name);
  });
  revalidateAll();
  return { ok: true, message: `${name} added.` };
}

/** Admin: records a mess expense, which then shows in the public accounts. */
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

/** Admin: saves mess settings all-or-nothing; one invalid field rejects the whole form. */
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

/** Admin: sends a notification to every user. */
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
  if (!rateLimit(`report:${u.id}`, 6, 60 * 60_000).ok)
    return { ok: false, message: "You've generated 6 reports in the last hour. Try again later." };
  const report = await buildWeeklyReport(u.name);
  mutate((d) => {
    d.reports = [report, ...(d.reports ?? [])].slice(0, 8);
    audit(d, u.name, "report.generate", `Weekly report for week ending ${report.weekEnding} (${report.source})`);
  });
  revalidateAll();
  return {
    ok: true,
    message:
      report.source === "gemini"
        ? "Weekly report written by Gemini from this week's data."
        : "Weekly report generated from this week's data.",
  };
}

/** Admin: restores the demo data to its starting state. */
export async function resetDemoAction(): Promise<Result> {
  await requireUser(["admin"]);
  resetDb();
  revalidateAll();
  return { ok: true, message: "Demo data reset." };
}

/** Returns the signed-in user's name and role, or null when signed out. */
export async function whoAmI() {
  const u = await currentUser();
  return u ? { name: u.name, role: u.role } : null;
}
