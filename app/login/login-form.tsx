"use client";

import { useActionState, useTransition } from "react";
import { Mail, Lock, ArrowRight, GraduationCap, ShieldCheck, Crown, CalendarCheck } from "lucide-react";
import { demoLoginAction, loginAction } from "@/app/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, null);
  const [demoPending, start] = useTransition();
  const demo = (k: string) => start(() => demoLoginAction(k));
  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl">
      <h2 className="text-lg font-black">Sign In</h2>
      <p className="text-xs text-slate-400">Enter your credentials to access your mess dashboard</p>
      <div className="mt-4 rounded-2xl border border-slate-700 bg-slate-800/40 p-3">
        <div className="mb-2 flex items-center justify-between text-[11px] font-bold">
          <span className="text-amber-400">✦ DEMO MODE ACTIVE</span>
          <span className="rounded bg-slate-700 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">1-Click Test</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[
            { k: "student", label: "Student (Wallet)", icon: GraduationCap, cls: "border-indigo-500/40 bg-indigo-500/15 text-indigo-200" },
            { k: "subscriber", label: "Student (Monthly)", icon: CalendarCheck, cls: "border-sky-500/40 bg-sky-500/15 text-sky-200" },
            { k: "admin", label: "Mess Admin", icon: ShieldCheck, cls: "border-emerald-500/40 bg-emerald-500/15 text-emerald-200" },
            { k: "warden", label: "Warden", icon: Crown, cls: "border-amber-500/40 bg-amber-500/15 text-amber-200" },
          ].map(({ k, label, icon: Icon, cls }) => (
            <button
              key={k}
              type="button"
              disabled={demoPending}
              onClick={() => demo(k)}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition hover:brightness-125 disabled:opacity-50 ${cls}`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
      </div>
      <form action={action} className="mt-5 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300" htmlFor="email">
            Email Address
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              id="email"
              name="email"
              autoComplete="username"
              type="email"
              required
              placeholder="you@campus.edu"
              className="w-full rounded-xl border border-slate-700 bg-slate-800/60 py-3 pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-amber-400/50"
            />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-300" htmlFor="password">
            Password
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              id="password"
              name="password"
              autoComplete="current-password"
              type="password"
              required
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-700 bg-slate-800/60 py-3 pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-amber-400/50"
            />
          </div>
        </div>
        {state && !state.ok && <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300">{state.message}</p>}
        <button
          disabled={pending}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {pending ? "Signing in…" : "Sign In to Dashboard"} <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
