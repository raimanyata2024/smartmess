/** Shared lookups: dishes, menus, ratings, audit log, notifications, photo library and a scan index. */
import { db, memo } from "../db";
import { id } from "../crypto";
import type { DB, Dish, Notification, Scan, Slot, User } from "../types";
import { SLOTS } from "../types";
import { PHOTO_LIBRARY, type Photo } from "../image-library";
import { must } from "../utils";

/* ───────────────────────── helpers ───────────────────────── */

/** Scan lookups, rebuilt only after a mutation. */
export function scanIndex() {
  return memo("scanIndex", (d) => {
    const eaten = new Set<string>();
    const byUser = new Map<string, Scan[]>();
    const servedBy = new Map<string, number>();
    for (const s of d.scans) {
      eaten.add(`${s.userId}|${s.date}|${s.slot}`);
      const list = byUser.get(s.userId);
      if (list) list.push(s);
      else byUser.set(s.userId, [s]);
      servedBy.set(`${s.date}|${s.slot}`, (servedBy.get(`${s.date}|${s.slot}`) ?? 0) + 1);
    }
    return { eaten, byUser, servedBy };
  });
}
/** True if the student's pass was scanned for this meal. */
export const hasEaten = (userId: string, date: string, slot: Slot) => scanIndex().eaten.has(`${userId}|${date}|${slot}`);
/** All scans of one student. */
export const scansOf = (userId: string) => scanIndex().byUser.get(userId) ?? [];

/** The dish with this id; throws if it doesn't exist. */
export function dishById(d: DB, dishId: string): Dish {
  return must(
    d.dishes.find((x) => x.id === dishId),
    "dish",
  );
}

/** The four meals of a day with their dish and menu entry. */
export function menuFor(date: string) {
  const d = db();
  return SLOTS.map((slot) => {
    const m = d.menu.find((x) => x.date === date && x.slot === slot);
    return { slot, entry: m, dish: m ? dishById(d, m.dishId) : undefined };
  });
}

/** Average star rating of a dish, to one decimal; 4.5 for a dish nobody has rated yet. */
export function avgRating(dishId: string): number {
  const r = db().ratings.filter((x) => x.dishId === dishId);
  if (!r.length) return 4.5;
  return +(r.reduce((s, x) => s + x.stars, 0) / r.length).toFixed(1);
}

/** Appends an entry to the audit log. */
export function audit(d: DB, actor: string, action: string, detail: string) {
  d.audit.unshift({ id: id("a_"), at: new Date().toISOString(), actor, action, detail });
  if (d.audit.length > 1000) d.audit.length = 1000;
}

/** Sends a notification to a user, a role ("role:admin") or everyone ("all"). */
export function notify(d: DB, userId: Notification["userId"], title: string, body: string, kind: Notification["kind"]) {
  d.notifications.unshift({ id: id("n_"), userId, title, body, at: new Date().toISOString(), readBy: [], kind });
}

/** Notifications a user can see: their own, their role's and broadcasts, newest first. */
export function notificationsFor(u: User) {
  return db().notifications.filter((n) => n.userId === u.id || n.userId === "all" || n.userId === `role:${u.role}`);
}

/** Admin uploads first, so a mess's own photo wins over a stock one for the same dish. */
export function allPhotos(): Photo[] {
  return [...(db().photos ?? []), ...PHOTO_LIBRARY];
}
