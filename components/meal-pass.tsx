"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Check, X, Copy, RefreshCw, Lock } from "lucide-react";
import { toast } from "sonner";
import { useAction } from "./client-ui";
import { btn } from "./ui";
import { cn } from "@/lib/utils";
import { getPassTokenAction, rotateQrSecretAction, setMealAction } from "@/app/actions";
import type { Slot } from "@/lib/types";

/* ───────── Eat / Skip toggle with cutoff ───────── */

/** Eat / Skip buttons for one meal, or a locked label once the cutoff has passed. */
export function MealToggle({
  date,
  slot,
  eating,
  locked,
  rebate,
  cutoffLabel,
  compact,
}: {
  date: string;
  slot: Slot;
  eating: boolean;
  locked: boolean;
  rebate: number;
  cutoffLabel: string;
  compact?: boolean;
}) {
  const { pending, run } = useAction();
  if (locked)
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 dark:text-rose-300 [.bg-slate-900_&]:text-rose-300">
        <Lock className="h-3 w-3" aria-hidden="true" /> Locked (cutoff {cutoffLabel}) • {eating ? "Eating" : "Skipped"}
      </span>
    );
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-pressed={eating}
        disabled={pending}
        onClick={() => run(() => setMealAction(date, slot, true))}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition",
          eating ? "border-emerald-700 bg-emerald-700 text-white" : "hover:bg-muted",
        )}
      >
        <Check className="h-3.5 w-3.5" /> {compact ? "Eat" : "I'm Eating"}
      </button>
      <button
        type="button"
        aria-pressed={!eating}
        disabled={pending}
        onClick={() => run(() => setMealAction(date, slot, false))}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition",
          !eating ? "border-rose-700 bg-rose-700 text-white" : "hover:bg-muted",
        )}
      >
        <X className="h-3.5 w-3.5" /> Skip{rebate ? ` (+₹${rebate})` : ""}
      </button>
      {!compact && <span className="text-[11px] text-muted-foreground">Cutoff {cutoffLabel}</span>}
    </div>
  );
}

/** Fetches a signed pass token, renders it as a QR image and fetches a new one when the window runs out. */
function useRotatingPass() {
  const [token, setToken] = useState("");
  const [img, setImg] = useState("");
  const [msLeft, setMsLeft] = useState(30000);
  const [windowMs, setWindowMs] = useState(30000);
  const expiresAt = useRef(0);

  const refresh = useCallback(async () => {
    const t = await getPassTokenAction();
    setToken(t.token);
    setWindowMs(t.windowMs);
    expiresAt.current = Date.now() + t.msLeft;
    setMsLeft(t.msLeft);
    setImg(await QRCode.toDataURL(t.token, { margin: 1, width: 320, color: { dark: "#0f172a", light: "#ffffff" } }));
  }, []);

  useEffect(() => {
    refresh();
    const tick = setInterval(() => {
      const left = expiresAt.current - Date.now();
      if (left <= 0) refresh();
      else setMsLeft(left);
    }, 250);
    return () => clearInterval(tick);
  }, [refresh]);

  return { token, img, msLeft, windowMs, refresh };
}

/** Plan, wallet and today's meal status shown under the QR. */
function PassFacts({ plan, wallet, todayStatus }: { plan: string; wallet: number; todayStatus: string }) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
      <div className="rounded-xl border p-2.5">
        <p className="text-muted-foreground">Plan</p>
        <p className="font-bold">{plan === "monthly" ? "Monthly (all meals)" : "Pay per meal"}</p>
      </div>
      <div className="rounded-xl border p-2.5">
        <p className="text-muted-foreground">Wallet</p>
        <p className="font-bold">₹{wallet}</p>
      </div>
      <div className="col-span-2 rounded-xl border p-2.5">
        <p className="text-muted-foreground">Now</p>
        <p className="font-bold">{todayStatus}</p>
      </div>
    </div>
  );
}

/* ───────── ⭐ Moving QR pass ───────── */

/** The student's live meal pass: a QR that changes every 30 seconds and can be reset if a phone is lost. */
export function MovingQR({
  name,
  rollNo,
  hostel,
  room,
  plan,
  wallet,
  todayStatus,
}: {
  name: string;
  rollNo: string;
  hostel: string;
  room: string;
  plan: string;
  wallet: number;
  todayStatus: string;
}) {
  const { token, img, msLeft, windowMs, refresh } = useRotatingPass();
  const { pending, run } = useAction();
  const secs = Math.ceil(msLeft / 1000);
  const pct = (msLeft / windowMs) * 100;
  return (
    <div className="mx-auto w-full max-w-sm overflow-hidden rounded-3xl border bg-card shadow-floating">
      <div className="bg-slate-900 px-5 py-4 text-white">
        <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">Live Meal Pass</p>
        <p className="text-lg font-black">{name}</p>
        <p className="text-xs text-slate-400">
          {rollNo} • {hostel} • Room {room}
        </p>
      </div>
      <div className="p-5">
        <div className="relative mx-auto aspect-square w-full max-w-[260px] rounded-2xl bg-white p-3">
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element -- data: URL QR regenerated every 30 s; next/image cannot optimise it
            <img src={img} alt="Rotating meal pass QR code" className="h-full w-full" />
          ) : (
            <div className="h-full w-full animate-pulse rounded-xl bg-slate-200" />
          )}
          {/* animated scan line makes a live pass easy to tell apart from a screenshot */}
          <div className="pointer-events-none absolute inset-x-3 top-3 h-0.5 animate-[scan_2s_ease-in-out_infinite] bg-emerald-500/80 shadow-[0_0_12px_2px_rgba(16,185,129,0.6)]" />
        </div>
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-emerald-500">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> LIVE
              {token
                ? ` • ${new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Kolkata" })}`
                : ""}
            </span>
            <span>
              New code in <b className="tabular-nums">{secs}s</b>
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-amber-400 transition-[width] duration-200" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <PassFacts plan={plan} wallet={wallet} todayStatus={todayStatus} />
        <details className="mt-3 text-xs text-muted-foreground">
          <summary className="cursor-pointer font-semibold">Demo: copy token for the admin scanner</summary>
          <div className="mt-2 flex items-center gap-2">
            <code className="flex-1 truncate rounded-lg bg-muted px-2 py-1.5 font-mono text-[10px]">{token}</code>
            <button
              className={cn(btn.ghost, btn.sm)}
              onClick={() => {
                navigator.clipboard.writeText(token);
                toast.success("Token copied");
              }}
              aria-label="Copy pass token"
            >
              <Copy className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </details>
        <button
          disabled={pending}
          onClick={() =>
            run(
              () => rotateQrSecretAction(),
              () => refresh(),
            )
          }
          className={cn(btn.ghost, btn.sm, "mt-3 w-full")}
        >
          <RefreshCw className="h-3 w-3" /> Lost phone? Reset my pass on all devices
        </button>
      </div>
    </div>
  );
}
