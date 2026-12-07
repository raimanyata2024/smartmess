"use client";
import { useActionState } from "react";
import { registerAction } from "@/app/actions";

const field = "w-full rounded-xl border border-slate-700 bg-slate-800/60 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-amber-400/50";

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, null);
  return (
    <form action={action} className="grid grid-cols-2 gap-3 rounded-3xl border border-slate-800 bg-slate-900/80 p-6">
      <div className="col-span-2"><label className="label">Full name</label><input name="name" required className={field} /></div>
      <div className="col-span-2"><label className="label">College email</label><input name="email" type="email" required className={field} /></div>
      <div><label className="label">Roll number</label><input name="rollNo" required className={field} placeholder="2024CS123" /></div>
      <div><label className="label">Password</label><input name="password" type="password" required minLength={6} className={field} /></div>
      <div><label className="label">Hostel block</label><input name="hostel" className={field} placeholder="Block A" /></div>
      <div><label className="label">Room</label><input name="room" className={field} placeholder="101" /></div>
      <div className="col-span-2">
        <label className="label">Payment model</label>
        <div className="grid grid-cols-2 gap-2">
          <label className="flex cursor-pointer gap-2 rounded-xl border border-slate-700 p-3 text-xs has-[:checked]:border-amber-400 has-[:checked]:bg-amber-400/10">
            <input type="radio" name="plan" value="payg" defaultChecked /> <span><b className="block text-sm">Pay per meal</b>Wallet is charged only when you eat</span>
          </label>
          <label className="flex cursor-pointer gap-2 rounded-xl border border-slate-700 p-3 text-xs has-[:checked]:border-amber-400 has-[:checked]:bg-amber-400/10">
            <input type="radio" name="plan" value="monthly" /> <span><b className="block text-sm">Monthly plan</b>All meals + rebates for skipped ones</span>
          </label>
        </div>
      </div>
      {state && !state.ok && <p className="col-span-2 rounded-lg bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300">{state.message}</p>}
      <button disabled={pending} className="col-span-2 rounded-xl bg-amber-400 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60">
        {pending ? "Creating…" : "Create account"}
      </button>
    </form>
  );
}
