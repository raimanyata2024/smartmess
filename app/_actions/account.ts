"use server";
/** Account actions for any signed-in user: notifications, profile, password, QR secret. */

import { mutate } from "@/lib/db";
import { requireUser, setSession } from "@/lib/auth";
import { hashPassword, id, verifyPassword } from "@/lib/crypto";
import { audit } from "@/lib/logic";
import { must } from "@/lib/utils";
import { revalidateAll } from "./shared";
import type { Result } from "./shared";

/** Marks every notification the signed-in user can see as read. */
export async function markNotificationsReadAction() {
  const u = await requireUser();
  mutate((d) => {
    d.notifications.forEach((n) => {
      if ((n.userId === u.id || n.userId === "all" || n.userId === `role:${u.role}`) && !n.readBy.includes(u.id)) n.readBy.push(u.id);
    });
  });
  revalidateAll();
}

/** Saves the signed-in user's name, hostel and room after validating them. */
export async function updateProfileAction(_: unknown, form: FormData): Promise<Result> {
  const u = await requireUser();
  mutate((d) => {
    const me = must(
      d.users.find((x) => x.id === u.id),
      "user",
    );
    me.name = String(form.get("name") || me.name).trim();
    me.phone = String(form.get("phone") || "").trim() || undefined;
    me.room = String(form.get("room") || me.room || "").trim();
    me.hostel = String(form.get("hostel") || me.hostel || "").trim();
    me.diet = form.get("diet") === "nonveg" ? "nonveg" : "veg";
  });
  revalidateAll();
  return { ok: true, message: "Profile updated." };
}

/** Changes the password after checking the current one, and signs out every other device. */
export async function changePasswordAction(_: unknown, form: FormData): Promise<Result> {
  const u = await requireUser();
  const cur = String(form.get("current") || "");
  const next = String(form.get("next") || "");
  if (!verifyPassword(cur, u.passwordHash)) return { ok: false, message: "Current password is wrong." };
  if (next.length < 6 || next.length > 128) return { ok: false, message: "New password must be 6–128 characters." };
  mutate((d) => {
    const me = must(
      d.users.find((x) => x.id === u.id),
      "user",
    );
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
    must(
      d.users.find((x) => x.id === u.id),
      "user",
    ).qrSecret = id();
    audit(d, u.name, "pass.revoke", "Meal pass secret regenerated");
  });
  return { ok: true, message: "Pass reset — any other device showing your pass is now invalid." };
}
