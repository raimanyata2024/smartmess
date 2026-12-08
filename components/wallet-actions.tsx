"use client";

import { useState } from "react";
import { Wallet, HelpCircle, Flag } from "lucide-react";
import { Modal, useAction } from "./client-ui";
import { btn } from "./ui";
import { cn } from "@/lib/utils";
import { buyPlanAction, disputeAction, switchToPaygAction, topUpAction } from "@/app/actions";

/* ───────── Wallet top-up ───────── */

/** Opens the wallet top-up dialog. */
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
            <button
              key={a}
              type="button"
              aria-pressed={amount === a}
              onClick={() => setAmount(a)}
              className={cn("rounded-xl border py-2.5 text-sm font-bold", amount === a && "border-amber-400 bg-amber-400/15")}
            >
              +₹{a}
            </button>
          ))}
        </div>
        <label className="label mt-4" htmlFor="topup-amount">
          Custom amount
        </label>
        <input
          id="topup-amount"
          type="number"
          min={50}
          max={10000}
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="input"
        />
        <p className="label mt-4" id="pay-with">
          Pay with
        </p>
        <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby="pay-with">
          {["UPI", "Card", "NetBanking"].map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={method === m}
              onClick={() => setMethod(m)}
              className={cn("rounded-xl border py-2 text-xs font-bold", method === m && "border-emerald-500 bg-emerald-500/15")}
            >
              {m}
            </button>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">
          Demo payment gateway — no real money is charged. Plug Razorpay/UPI into <code>topUpAction</code> for production.
        </p>
        <button
          disabled={pending}
          onClick={() =>
            run(
              () => topUpAction(amount, method),
              (ok) => ok && setOpen(false),
            )
          }
          className={cn(btn.primary, "mt-4 w-full")}
        >
          {pending ? "Processing…" : `Pay ₹${amount}`}
        </button>
      </Modal>
    </>
  );
}

/** Buy the monthly plan or switch back to paying per meal. */
export function PlanButtons({ plan, price }: { plan: string; price: number }) {
  const { pending, run } = useAction();
  const [open, setOpen] = useState(false);
  if (plan === "monthly")
    return (
      <button
        disabled={pending}
        className={btn.ghost}
        onClick={() =>
          confirm("Switch to pay-per-meal? Your current monthly plan will stop covering meals.") && run(() => switchToPaygAction())
        }
      >
        Switch to pay-per-meal
      </button>
    );
  return (
    <>
      <button className={btn.primary} onClick={() => setOpen(true)}>
        Buy monthly plan • ₹{price.toLocaleString("en-IN")}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Monthly subscription">
        <ul className="space-y-2 text-sm">
          <li>✅ All 4 meals every day until the end of this month</li>
          <li>✅ Cancel a meal before its cutoff → rebate credited to your wallet</li>
          <li>✅ Same rotating QR pass — no tokens</li>
        </ul>
        <button
          disabled={pending}
          className={cn(btn.primary, "mt-5 w-full")}
          onClick={() =>
            run(
              () => buyPlanAction("UPI"),
              (ok) => ok && setOpen(false),
            )
          }
        >
          {pending ? "Processing…" : `Pay ₹${price.toLocaleString("en-IN")} via UPI (demo)`}
        </button>
      </Modal>
    </>
  );
}

/* ───────── ⭐ Why was I charged? ───────── */

/** Explains one wallet deduction (scan time, gate, meal, dish) and lets the student dispute it. */
export function WhyCharged({
  txnId,
  note,
  amount,
  scanTime,
  gate,
  scannedBy,
  dish,
  slot,
  date,
  disputed,
}: {
  txnId: string;
  note: string;
  amount: number;
  scanTime: string;
  gate: string;
  scannedBy: string;
  dish: string;
  slot: string;
  date: string;
  disputed: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const { pending, run } = useAction();
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-1 text-[11px] font-bold text-sky-600 hover:bg-sky-500/20 dark:text-sky-300"
      >
        <HelpCircle className="h-3 w-3" /> Why was I charged?
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Why was I charged?">
        <div className="rounded-2xl border bg-muted/40 p-4">
          <p className="text-3xl font-black text-rose-500">−₹{Math.abs(amount)}</p>
          <p className="mt-1 text-sm font-semibold">{note}</p>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Meal</dt>
            <dd className="font-bold capitalize">
              {slot} • {date}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Dish served</dt>
            <dd className="font-bold">{dish}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Your pass was scanned at</dt>
            <dd className="font-bold">{scanTime}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Entry point</dt>
            <dd className="font-bold">
              {gate} • by {scannedBy}
            </dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-muted-foreground">
          Charges happen only when your live QR is scanned at the counter. Every scan is logged with the time, gate and staff member.
        </p>
        {disputed ? (
          <p className="mt-4 rounded-xl bg-amber-400/15 p-3 text-sm font-semibold text-amber-600 dark:text-amber-300">
            Dispute {disputed} is already open for this charge.
          </p>
        ) : (
          <div className="mt-4 border-t pt-4">
            <p className="text-sm font-bold">Wasn&apos;t you?</p>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. I was at the lab during dinner"
              className="input mt-2 h-20"
            />
            <button
              disabled={pending}
              onClick={() =>
                run(
                  () => disputeAction(txnId, reason),
                  (ok) => ok && setOpen(false),
                )
              }
              className={cn(btn.danger, "mt-3 w-full")}
            >
              <Flag className="h-4 w-4" /> Dispute this charge (1 click)
            </button>
          </div>
        )}
      </Modal>
    </>
  );
}
