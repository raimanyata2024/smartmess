"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Check, X, Wallet, ShieldCheck, Copy, RefreshCw, HelpCircle, Flag, Plane, Star as StarIcon, Plus, Lock } from "lucide-react";
import { toast } from "sonner";
import { Modal, Stars, useAction } from "./client-ui";
import { btn } from "./ui";
import { cn } from "@/lib/utils";
import {
  buyPlanAction, complaintAction, disputeAction, getPassTokenAction, leaveAction, rateMealAction, rotateQrSecretAction,
  setMealAction, switchToPaygAction, topUpAction,
} from "@/app/actions";
import type { ComplaintCategory, Slot } from "@/lib/types";

/* ───────── Eat / Skip toggle with cutoff ───────── */

export function MealToggle({ date, slot, eating, locked, rebate, cutoffLabel, compact }: { date: string; slot: Slot; eating: boolean; locked: boolean; rebate: number; cutoffLabel: string; compact?: boolean }) {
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
        className={cn("inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition", eating ? "border-emerald-700 bg-emerald-700 text-white" : "hover:bg-muted")}
      >
        <Check className="h-3.5 w-3.5" /> {compact ? "Eat" : "I'm Eating"}
      </button>
      <button
        type="button"
        aria-pressed={!eating}
        disabled={pending}
        onClick={() => run(() => setMealAction(date, slot, false))}
        className={cn("inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition", !eating ? "border-rose-700 bg-rose-700 text-white" : "hover:bg-muted")}
      >
        <X className="h-3.5 w-3.5" /> Skip{rebate ? ` (+₹${rebate})` : ""}
      </button>
      {!compact && <span className="text-[11px] text-muted-foreground">Cutoff {cutoffLabel}</span>}
    </div>
  );
}

/* ───────── ⭐ Moving QR pass ───────── */

export function MovingQR({ name, rollNo, hostel, room, plan, wallet, todayStatus }: { name: string; rollNo: string; hostel: string; room: string; plan: string; wallet: number; todayStatus: string }) {
  const [token, setToken] = useState("");
  const [img, setImg] = useState("");
  const [msLeft, setMsLeft] = useState(30000);
  const [windowMs, setWindowMs] = useState(30000);
  const expiresAt = useRef(0);
  const { pending, run } = useAction();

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

  const secs = Math.ceil(msLeft / 1000);
  const pct = (msLeft / windowMs) * 100;
  return (
    <div className="mx-auto w-full max-w-sm overflow-hidden rounded-3xl border bg-card shadow-floating">
      <div className="bg-slate-900 px-5 py-4 text-white">
        <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">Live Meal Pass</p>
        <p className="text-lg font-black">{name}</p>
        <p className="text-xs text-slate-400">{rollNo} • {hostel} • Room {room}</p>
      </div>
      <div className="p-5">
        <div className="relative mx-auto aspect-square w-full max-w-[260px] rounded-2xl bg-white p-3">
          {img ? (
            // generated in the browser as a data: URL every 30 s, so next/image has nothing to optimise
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} alt="Rotating meal pass QR code" className="h-full w-full" />
          ) : <div className="h-full w-full animate-pulse rounded-xl bg-slate-200" />}
          {/* animated scan line makes a live pass easy to tell apart from a screenshot */}
          <div className="pointer-events-none absolute inset-x-3 top-3 h-0.5 animate-[scan_2s_ease-in-out_infinite] bg-emerald-500/80 shadow-[0_0_12px_2px_rgba(16,185,129,0.6)]" />
        </div>
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-emerald-500"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> LIVE{token ? ` • ${new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Kolkata" })}` : ""}</span>
            <span>New code in <b className="tabular-nums">{secs}s</b></span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-amber-400 transition-[width] duration-200" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl border p-2.5"><p className="text-muted-foreground">Plan</p><p className="font-bold">{plan === "monthly" ? "Monthly (all meals)" : "Pay per meal"}</p></div>
          <div className="rounded-xl border p-2.5"><p className="text-muted-foreground">Wallet</p><p className="font-bold">₹{wallet}</p></div>
          <div className="col-span-2 rounded-xl border p-2.5"><p className="text-muted-foreground">Now</p><p className="font-bold">{todayStatus}</p></div>
        </div>
        <details className="mt-3 text-xs text-muted-foreground">
          <summary className="cursor-pointer font-semibold">Demo: copy token for the admin scanner</summary>
          <div className="mt-2 flex items-center gap-2">
            <code className="flex-1 truncate rounded-lg bg-muted px-2 py-1.5 font-mono text-[10px]">{token}</code>
            <button className={cn(btn.ghost, btn.sm)} onClick={() => { navigator.clipboard.writeText(token); toast.success("Token copied"); }} aria-label="Copy pass token">
              <Copy className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </details>
        <button disabled={pending} onClick={() => run(() => rotateQrSecretAction(), () => refresh())} className={cn(btn.ghost, btn.sm, "mt-3 w-full")}>
          <RefreshCw className="h-3 w-3" /> Lost phone? Reset my pass on all devices
        </button>
      </div>
    </div>
  );
}

/* ───────── Wallet top-up ───────── */

export function TopUpButton({ className, label = "Top Up Wallet" }: { className?: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(500);
  const [method, setMethod] = useState("UPI");
  const { pending, run } = useAction();
  return (
    <>
      <button className={className ?? btn.primary} onClick={() => setOpen(true)}>
        <Wallet className="h-4 w-4" /> {label}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Top up dining wallet">
        <div className="grid grid-cols-4 gap-2">
          {[100, 250, 500, 1000].map((a) => (
            <button key={a} type="button" aria-pressed={amount === a} onClick={() => setAmount(a)} className={cn("rounded-xl border py-2.5 text-sm font-bold", amount === a && "border-amber-400 bg-amber-400/15")}>+₹{a}</button>
          ))}
        </div>
        <label className="label mt-4" htmlFor="topup-amount">Custom amount</label>
        <input id="topup-amount" type="number" min={50} max={10000} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="input" />
        <p className="label mt-4" id="pay-with">Pay with</p>
        <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby="pay-with">
          {["UPI", "Card", "NetBanking"].map((m) => (
            <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)} className={cn("rounded-xl border py-2 text-xs font-bold", method === m && "border-emerald-500 bg-emerald-500/15")}>{m}</button>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">Demo payment gateway — no real money is charged. Plug Razorpay/UPI into <code>topUpAction</code> for production.</p>
        <button disabled={pending} onClick={() => run(() => topUpAction(amount, method), (ok) => ok && setOpen(false))} className={cn(btn.primary, "mt-4 w-full")}>
          {pending ? "Processing…" : `Pay ₹${amount}`}
        </button>
      </Modal>
    </>
  );
}

export function PlanButtons({ plan, price }: { plan: string; price: number }) {
  const { pending, run } = useAction();
  const [open, setOpen] = useState(false);
  if (plan === "monthly")
    return (
      <button disabled={pending} className={btn.ghost} onClick={() => confirm("Switch to pay-per-meal? Your current monthly plan will stop covering meals.") && run(() => switchToPaygAction())}>
        Switch to pay-per-meal
      </button>
    );
  return (
    <>
      <button className={btn.primary} onClick={() => setOpen(true)}>Buy monthly plan • ₹{price.toLocaleString("en-IN")}</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Monthly subscription">
        <ul className="space-y-2 text-sm">
          <li>✅ All 4 meals every day until the end of this month</li>
          <li>✅ Cancel a meal before its cutoff → rebate credited to your wallet</li>
          <li>✅ Same rotating QR pass — no tokens</li>
        </ul>
        <button disabled={pending} className={cn(btn.primary, "mt-5 w-full")} onClick={() => run(() => buyPlanAction("UPI"), (ok) => ok && setOpen(false))}>
          {pending ? "Processing…" : `Pay ₹${price.toLocaleString("en-IN")} via UPI (demo)`}
        </button>
      </Modal>
    </>
  );
}

/* ───────── ⭐ Why was I charged? ───────── */

export function WhyCharged({ txnId, note, amount, scanTime, gate, scannedBy, dish, slot, date, disputed }: { txnId: string; note: string; amount: number; scanTime: string; gate: string; scannedBy: string; dish: string; slot: string; date: string; disputed: string | null }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const { pending, run } = useAction();
  return (
    <>
      <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-1 text-[11px] font-bold text-sky-600 hover:bg-sky-500/20 dark:text-sky-300">
        <HelpCircle className="h-3 w-3" /> Why was I charged?
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Why was I charged?">
        <div className="rounded-2xl border bg-muted/40 p-4">
          <p className="text-3xl font-black text-rose-500">−₹{Math.abs(amount)}</p>
          <p className="mt-1 text-sm font-semibold">{note}</p>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-xs text-muted-foreground">Meal</dt><dd className="font-bold capitalize">{slot} • {date}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Dish served</dt><dd className="font-bold">{dish}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Your pass was scanned at</dt><dd className="font-bold">{scanTime}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Entry point</dt><dd className="font-bold">{gate} • by {scannedBy}</dd></div>
        </dl>
        <p className="mt-4 text-xs text-muted-foreground">Charges happen only when your live QR is scanned at the counter. Every scan is logged with the time, gate and staff member.</p>
        {disputed ? (
          <p className="mt-4 rounded-xl bg-amber-400/15 p-3 text-sm font-semibold text-amber-600 dark:text-amber-300">Dispute {disputed} is already open for this charge.</p>
        ) : (
          <div className="mt-4 border-t pt-4">
            <p className="text-sm font-bold">Wasn&apos;t you?</p>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. I was at the lab during dinner" className="input mt-2 h-20" />
            <button disabled={pending} onClick={() => run(() => disputeAction(txnId, reason), (ok) => ok && setOpen(false))} className={cn(btn.danger, "mt-3 w-full")}>
              <Flag className="h-4 w-4" /> Dispute this charge (1 click)
            </button>
          </div>
        )}
      </Modal>
    </>
  );
}

/* ───────── Rate meal ───────── */

export function RateMealButton({ date, slot, dish }: { date: string; slot: Slot; dish: string }) {
  const [open, setOpen] = useState(false);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const { pending, run } = useAction();
  return (
    <>
      <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-300">
        <StarIcon className="h-3.5 w-3.5" /> Rate Meal
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Rate: ${dish}`}>
        <div className="flex justify-center"><Stars value={stars} onChange={setStars} size={36} /></div>
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Taste, temperature, portion… (optional)" className="input mt-4 h-24" />
        <button disabled={pending || !stars} onClick={() => run(() => rateMealAction(date, slot, stars, comment), (ok) => ok && setOpen(false))} className={cn(btn.primary, "mt-4 w-full")}>
          Submit rating
        </button>
      </Modal>
    </>
  );
}

/* ───────── Complaint ───────── */

const CATS: { v: ComplaintCategory; l: string }[] = [
  { v: "food_quality", l: "Food quality" },
  { v: "hygiene", l: "Hygiene" },
  { v: "service", l: "Service / queue" },
  { v: "timing", l: "Timings" },
  { v: "billing_dispute", l: "Billing" },
  { v: "other", l: "Other" },
];

export function NewComplaintButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState<ComplaintCategory>("food_quality");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const { pending, run } = useAction();
  return (
    <>
      <button className={className ?? btn.primary} onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New Complaint</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Raise a complaint">
        <p className="label" id="complaint-cat">Category</p>
        <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby="complaint-cat">
          {CATS.map((c) => (
            <button key={c.v} type="button" aria-pressed={cat === c.v} onClick={() => setCat(c.v)} className={cn("rounded-xl border px-2 py-2 text-xs font-bold", cat === c.v && "border-amber-400 bg-amber-400/15")}>{c.l}</button>
          ))}
        </div>
        <label className="label mt-4" htmlFor="complaint-title">Title</label>
        <input id="complaint-title" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} className="input" placeholder="Short summary" />
        <label className="label mt-4" htmlFor="complaint-body">Details</label>
        <textarea id="complaint-body" maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)} className="input h-28" placeholder="What happened, when, where?" />
        <p className="mt-2 text-[11px] text-muted-foreground">⏱ Not resolved in 48 hours? It is escalated to the warden automatically.</p>
        <button disabled={pending} onClick={() => run(() => complaintAction(cat, title, body), (ok) => { if (ok) { setOpen(false); setTitle(""); setBody(""); } })} className={cn(btn.primary, "mt-4 w-full")}>
          Submit complaint
        </button>
      </Modal>
    </>
  );
}

/* ───────── Mess leave ───────── */

export function LeaveButton({ className, rebateNote }: { className?: string; rebateNote: string }) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const { pending, run } = useAction();
  return (
    <>
      <button className={className ?? btn.ghost} onClick={() => setOpen(true)}><Plane className="h-4 w-4" /> Mess Leave (Rebate)</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Going home? Apply mess leave">
        <p className="text-sm text-muted-foreground">All meals in this range whose cutoff hasn&apos;t passed will be cancelled. {rebateNote}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="leave-from">From</label><input id="leave-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input" /></div>
          <div><label className="label" htmlFor="leave-to">To</label><input id="leave-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input" /></div>
        </div>
        <button disabled={pending} onClick={() => run(() => leaveAction(from, to), (ok) => ok && setOpen(false))} className={cn(btn.primary, "mt-4 w-full")}>
          <ShieldCheck className="h-4 w-4" /> Apply leave
        </button>
      </Modal>
    </>
  );
}
