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

/** Form to edit name, hostel and room. */
export function ProfileForm({
  name,
  phone,
  hostel,
  room,
  diet,
  student,
}: {
  name: string;
  phone: string;
  hostel: string;
  room: string;
  diet: string;
  student: boolean;
}) {
  const [state, action, pending] = useActionState(updateProfileAction, null);
  useToast(state);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="label" htmlFor="f-name">
          Full name
        </label>
        <input id="f-name" name="name" defaultValue={name} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="f-phone">
          Phone
        </label>
        <input id="f-phone" name="phone" defaultValue={phone} className="input" />
      </div>
      {student && (
        <>
          <div>
            <label className="label" htmlFor="f-diet">
              Diet preference
            </label>
            <select id="f-diet" name="diet" defaultValue={diet} className="input">
              <option value="veg">Vegetarian</option>
              <option value="nonveg">Non-vegetarian</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="f-hostel">
              Hostel block
            </label>
            <input id="f-hostel" name="hostel" defaultValue={hostel} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="f-room">
              Room
            </label>
            <input id="f-room" name="room" defaultValue={room} className="input" />
          </div>
        </>
      )}
      <button disabled={pending} className={`${btn.primary} sm:col-span-2`}>
        Save profile
      </button>
    </form>
  );
}

/** Form to change the password. */
export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, null);
  useToast(state);
  return (
    <form action={action} className="grid gap-4">
      <div>
        <label className="label" htmlFor="f-current">
          Current password
        </label>
        <input id="f-current" type="password" name="current" className="input" required />
      </div>
      <div>
        <label className="label" htmlFor="f-next">
          New password
        </label>
        <input id="f-next" type="password" name="next" className="input" required minLength={6} />
      </div>
      <button disabled={pending} className={btn.dark}>
        Change password
      </button>
    </form>
  );
}
