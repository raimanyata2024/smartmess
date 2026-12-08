"use client";

import { useState } from "react";
import { ShieldCheck, Plane, Star as StarIcon, Plus } from "lucide-react";
import { Modal, Stars, useAction } from "./client-ui";
import { btn } from "./ui";
import { cn } from "@/lib/utils";
import { complaintAction, leaveAction, rateMealAction } from "@/app/actions";
import type { ComplaintCategory, Slot } from "@/lib/types";

/* ───────── Rate meal ───────── */

/** Opens the star-rating dialog for a meal the student ate. */
export function RateMealButton({ date, slot, dish }: { date: string; slot: Slot; dish: string }) {
  const [open, setOpen] = useState(false);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const { pending, run } = useAction();
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-300"
      >
        <StarIcon className="h-3.5 w-3.5" /> Rate Meal
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Rate: ${dish}`}>
        <div className="flex justify-center">
          <Stars value={stars} onChange={setStars} size={36} />
        </div>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Taste, temperature, portion… (optional)"
          className="input mt-4 h-24"
        />
        <button
          disabled={pending || !stars}
          onClick={() =>
            run(
              () => rateMealAction(date, slot, stars, comment),
              (ok) => ok && setOpen(false),
            )
          }
          className={cn(btn.primary, "mt-4 w-full")}
        >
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

/** Opens the dialog to raise a complaint. */
export function NewComplaintButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState<ComplaintCategory>("food_quality");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const { pending, run } = useAction();
  return (
    <>
      <button className={className ?? btn.primary} onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> New Complaint
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Raise a complaint">
        <p className="label" id="complaint-cat">
          Category
        </p>
        <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby="complaint-cat">
          {CATS.map((c) => (
            <button
              key={c.v}
              type="button"
              aria-pressed={cat === c.v}
              onClick={() => setCat(c.v)}
              className={cn("rounded-xl border px-2 py-2 text-xs font-bold", cat === c.v && "border-amber-400 bg-amber-400/15")}
            >
              {c.l}
            </button>
          ))}
        </div>
        <label className="label mt-4" htmlFor="complaint-title">
          Title
        </label>
        <input
          id="complaint-title"
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="input"
          placeholder="Short summary"
        />
        <label className="label mt-4" htmlFor="complaint-body">
          Details
        </label>
        <textarea
          id="complaint-body"
          maxLength={1000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="input h-28"
          placeholder="What happened, when, where?"
        />
        <p className="mt-2 text-[11px] text-muted-foreground">⏱ Not resolved in 48 hours? It is escalated to the warden automatically.</p>
        <button
          disabled={pending}
          onClick={() =>
            run(
              () => complaintAction(cat, title, body),
              (ok) => {
                if (ok) {
                  setOpen(false);
                  setTitle("");
                  setBody("");
                }
              },
            )
          }
          className={cn(btn.primary, "mt-4 w-full")}
        >
          Submit complaint
        </button>
      </Modal>
    </>
  );
}

/* ───────── Mess leave ───────── */

/** Opens the dialog to cancel meals over a date range. */
export function LeaveButton({ className, rebateNote }: { className?: string; rebateNote: string }) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const { pending, run } = useAction();
  return (
    <>
      <button className={className ?? btn.ghost} onClick={() => setOpen(true)}>
        <Plane className="h-4 w-4" /> Mess Leave (Rebate)
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Going home? Apply mess leave">
        <p className="text-sm text-muted-foreground">
          All meals in this range whose cutoff hasn&apos;t passed will be cancelled. {rebateNote}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="leave-from">
              From
            </label>
            <input id="leave-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="leave-to">
              To
            </label>
            <input id="leave-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input" />
          </div>
        </div>
        <button
          disabled={pending}
          onClick={() =>
            run(
              () => leaveAction(from, to),
              (ok) => ok && setOpen(false),
            )
          }
          className={cn(btn.primary, "mt-4 w-full")}
        >
          <ShieldCheck className="h-4 w-4" /> Apply leave
        </button>
      </Modal>
    </>
  );
}
