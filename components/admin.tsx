"use client";

import { useActionState, useState } from "react";
import { Send, RotateCcw } from "lucide-react";
import { Modal, useAction } from "./client-ui";
import { btn } from "./ui";
import { cn } from "@/lib/utils";
import { useFormToast } from "./use-form-toast";
import { broadcastAction, expenseAction, resetDemoAction, settingsAction, updateComplaintAction, weeklyReportAction } from "@/app/actions";
import type { ComplaintStatus, Expense } from "@/lib/types";
/* ───────── complaint handling (admin + warden) ───────── */

/** Status, remark and refund controls for one complaint (admin and warden). */
export function ComplaintActions({
  id,
  status,
  dispute,
  refunded,
  suggestedReply,
}: {
  id: string;
  status: ComplaintStatus;
  dispute: boolean;
  refunded: boolean;
  suggestedReply?: string;
}) {
  const [open, setOpen] = useState(false);
  const [st, setSt] = useState<ComplaintStatus>(status === "open" ? "in_progress" : status);
  const [remark, setRemark] = useState("");
  const [refund, setRefund] = useState(false);
  const { pending, run } = useAction();
  return (
    <>
      <button className={cn(btn.primary, btn.sm)} onClick={() => setOpen(true)}>
        Respond
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Update complaint">
        <p className="label" id="complaint-status">
          Status
        </p>
        <div className="grid grid-cols-4 gap-2" role="group" aria-labelledby="complaint-status">
          {(["open", "in_progress", "resolved", "escalated"] as ComplaintStatus[]).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={st === s}
              onClick={() => setSt(s)}
              className={cn("rounded-xl border py-2 text-[11px] font-bold capitalize", st === s && "border-amber-400 bg-amber-400/15")}
            >
              {s.replace("_", " ")}
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-end justify-between gap-2">
          <label className="label mb-0" htmlFor="complaint-remark">
            Remark (visible to the student)
          </label>
          {suggestedReply && (
            <button
              type="button"
              onClick={() => setRemark(suggestedReply)}
              className="text-xs font-bold text-violet-700 underline-offset-2 hover:underline dark:text-violet-300"
            >
              ✦ Use suggested reply
            </button>
          )}
        </div>
        <textarea
          id="complaint-remark"
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          className="input mt-1 h-24"
          maxLength={1000}
        />
        {dispute && !refunded && (
          <label className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm font-semibold">
            <input type="checkbox" checked={refund} onChange={(e) => setRefund(e.target.checked)} /> Uphold dispute & refund the charge to
            the wallet
          </label>
        )}
        <button
          disabled={pending}
          onClick={() =>
            run(
              () => updateComplaintAction(id, st, remark, refund),
              (ok) => ok && setOpen(false),
            )
          }
          className={cn(btn.primary, "mt-4 w-full")}
        >
          Save
        </button>
      </Modal>
    </>
  );
}

/** Asks the server to write this week's report; the page re-renders with it. */
export function GenerateReportButton({ ai }: { ai: boolean }) {
  const { pending, run } = useAction();
  return (
    <button disabled={pending} onClick={() => run(() => weeklyReportAction())} className={cn(btn.primary, btn.sm)} aria-busy={pending}>
      {pending ? "Writing report…" : ai ? "✦ Generate with Gemini" : "Generate report"}
    </button>
  );
}

/* ───────── finance ───────── */

/** Inline form to record an expense. */
export function ExpenseForm({ today }: { today: string }) {
  const { pending, run } = useAction();
  const [cat, setCat] = useState<Expense["category"]>("groceries");
  const [amt, setAmt] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(today);
  return (
    <div className="grid gap-3 sm:grid-cols-5">
      <select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value as Expense["category"])} className="input">
        {["groceries", "staff", "utilities", "maintenance", "gas", "other"].map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <input
        type="number"
        value={amt}
        onChange={(e) => setAmt(e.target.value)}
        placeholder="Amount ₹"
        aria-label="Amount in rupees"
        className="input"
      />
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note" aria-label="Note" className="input" />
      <input type="date" aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
      <button
        disabled={pending}
        onClick={() =>
          run(
            () => expenseAction(cat, Number(amt), note, date),
            (ok) => {
              if (ok) {
                setAmt("");
                setNote("");
              }
            },
          )
        }
        className={btn.primary}
      >
        Add expense
      </button>
    </div>
  );
}

/* ───────── settings ───────── */

/** Wraps the mess-settings fields in a form that saves them through the server action. */
export function SettingsForm({ children }: { children: React.ReactNode }) {
  const [state, action, pending] = useActionState(settingsAction, null);
  useFormToast(state);
  return (
    <form action={action}>
      {children}
      <button disabled={pending} className={cn(btn.primary, "mt-5")}>
        Save settings
      </button>
    </form>
  );
}

/** Form to send a notification to every user. */
export function BroadcastForm() {
  const { pending, run } = useAction();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  return (
    <div className="space-y-3">
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" aria-label="Title" className="input" />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message to all students" className="input h-20" />
      <button
        disabled={pending}
        onClick={() =>
          run(
            () => broadcastAction(title, body),
            (ok) => {
              if (ok) {
                setTitle("");
                setBody("");
              }
            },
          )
        }
        className={btn.dark}
      >
        <Send className="h-4 w-4" /> Send announcement
      </button>
    </div>
  );
}

/** Restores the demo data after a confirmation. */
export function ResetButton() {
  const { pending, run } = useAction();
  return (
    <button
      disabled={pending}
      onClick={() => confirm("Reset ALL data to the demo seed? This cannot be undone.") && run(() => resetDemoAction())}
      className={btn.danger}
    >
      <RotateCcw className="h-4 w-4" /> Reset demo data
    </button>
  );
}

export { MenuCell, AddDishButton, FoodRecordForm } from "./menu-admin";
export { StockButton, AddItemButton } from "./stock-admin";
