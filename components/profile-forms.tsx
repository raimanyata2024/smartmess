"use client";
import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { changePasswordAction, updateProfileAction } from "@/app/actions";
import { btn } from "./ui";

function useToast(state: { ok: boolean; message: string } | null) {
  useEffect(() => {
    if (state) (state.ok ? toast.success : toast.error)(state.message);
  }, [state]);
}

export function ProfileForm({ name, phone, hostel, room, diet, student }: { name: string; phone: string; hostel: string; room: string; diet: string; student: boolean }) {
  const [state, action, pending] = useActionState(updateProfileAction, null);
  useToast(state);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><label className="label">Full name</label><input name="name" defaultValue={name} className="input" /></div>
      <div><label className="label">Phone</label><input name="phone" defaultValue={phone} className="input" /></div>
      {student && <>
        <div><label className="label">Diet preference</label>
          <select name="diet" defaultValue={diet} className="input"><option value="veg">Vegetarian</option><option value="nonveg">Non-vegetarian</option></select></div>
        <div><label className="label">Hostel block</label><input name="hostel" defaultValue={hostel} className="input" /></div>
        <div><label className="label">Room</label><input name="room" defaultValue={room} className="input" /></div>
      </>}
      <button disabled={pending} className={`${btn.primary} sm:col-span-2`}>Save profile</button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, null);
  useToast(state);
  return (
    <form action={action} className="grid gap-4">
      <div><label className="label">Current password</label><input type="password" name="current" className="input" required /></div>
      <div><label className="label">New password</label><input type="password" name="next" className="input" required minLength={6} /></div>
      <button disabled={pending} className={btn.dark}>Change password</button>
    </form>
  );
}
