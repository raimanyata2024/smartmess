"use client";

import { useActionState, useEffect, useState } from "react";
import { Plus, PackagePlus, Send, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Modal, useAction } from "./client-ui";
import { btn } from "./ui";
import { cn } from "@/lib/utils";
import {
  addDishAction, addInventoryItemAction, broadcastAction, expenseAction, foodRecordAction, resetDemoAction,
  setMenuAction, settingsAction, stockAction, updateComplaintAction, weeklyReportAction,
} from "@/app/actions";
import type { ComplaintStatus, Expense, Slot } from "@/lib/types";
import type { Photo } from "@/lib/image-library";
import { AutoPhotoField } from "./photo-picker";

/* ───────── menu cell ───────── */

export function MenuCell({ date, slot, dishId, special, dishes }: { date: string; slot: Slot; dishId: string; special: boolean; dishes: { id: string; name: string; emoji: string }[] }) {
  const { pending, run } = useAction();
  const [val, setVal] = useState(dishId);
  const [sp, setSp] = useState(special);
  const dirty = val !== dishId || sp !== special;
  return (
    <div className="space-y-1.5">
      <select value={val} onChange={(e) => setVal(e.target.value)} className="input !px-2 !py-1.5 text-xs">
        {dishes.map((d) => <option key={d.id} value={d.id}>{d.emoji} {d.name}</option>)}
      </select>
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-1 text-[10px] text-muted-foreground"><input type="checkbox" checked={sp} onChange={(e) => setSp(e.target.checked)} /> Special</label>
        {dirty && <button disabled={pending} onClick={() => run(() => setMenuAction(date, slot, val, sp))} className={cn(btn.primary, btn.sm)}>Save</button>}
      </div>
    </div>
  );
}

function useFormToast(state: { ok: boolean; message: string } | null) {
  useEffect(() => {
    if (state) (state.ok ? toast.success : toast.error)(state.message);
  }, [state]);
}

export function AddDishButton({ photos }: { photos: Photo[] }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [state, action, pending] = useActionState(addDishAction, null);
  useFormToast(state);
  useEffect(() => { if (state?.ok) { setOpen(false); setName(""); } }, [state]);
  return (
    <>
      <button className={btn.primary} onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add dish</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Add a dish to the library">
        <form action={action} className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><label className="label" htmlFor="f-name">Name</label><input id="f-name" name="name" value={name} onChange={(e) => setName(e.target.value)} className="input" required placeholder="e.g. Hyderabadi Chicken Biryani" /></div>
          <AutoPhotoField name={name} photos={photos} />
          <div className="col-span-2"><label className="label" htmlFor="f-description">Description</label><textarea id="f-description" name="description" className="input h-20" /></div>
          <div><label className="label" htmlFor="f-emoji">Emoji</label><input id="f-emoji" name="emoji" className="input" defaultValue="🍽️" /></div>
          <div><label className="label" htmlFor="f-veg">Type</label><select id="f-veg" name="veg" className="input"><option value="veg">Veg</option><option value="nonveg">Non-veg</option></select></div>
          <div><label className="label" htmlFor="f-kcal">Calories</label><input id="f-kcal" name="kcal" type="number" className="input" /></div>
          <div><label className="label" htmlFor="f-protein">Protein (g)</label><input id="f-protein" name="protein" type="number" className="input" /></div>
          <button disabled={pending} className={cn(btn.primary, "col-span-2")}>Add dish</button>
        </form>
      </Modal>
    </>
  );
}

/* ───────── food record ───────── */

export function FoodRecordForm({ date, slots }: { date: string; slots: Slot[] }) {
  const { pending, run } = useAction();
  const [d, setD] = useState(date);
  const [slot, setSlot] = useState<Slot>(slots[0] ?? "lunch");
  const [prep, setPrep] = useState("");
  const [left, setLeft] = useState("");
  return (
    <div className="grid gap-3 sm:grid-cols-5">
      <input type="date" value={d} onChange={(e) => setD(e.target.value)} className="input" />
      <select value={slot} onChange={(e) => setSlot(e.target.value as Slot)} className="input">
        {(["breakfast", "lunch", "snacks", "dinner"] as Slot[]).map((s) => <option key={s}>{s}</option>)}
      </select>
      <input type="number" step="0.1" placeholder="Prepared (kg)" value={prep} onChange={(e) => setPrep(e.target.value)} className="input" />
      <input type="number" step="0.1" placeholder="Leftover (kg)" value={left} onChange={(e) => setLeft(e.target.value)} className="input" />
      <button disabled={pending} onClick={() => run(() => foodRecordAction(d, slot, Number(prep), Number(left)), (ok) => { if (ok) { setPrep(""); setLeft(""); } })} className={btn.primary}>Log record</button>
    </div>
  );
}

/* ───────── inventory ───────── */

export function StockButton({ itemId, name, unit }: { itemId: string; name: string; unit: string }) {
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState<"purchase" | "consumed" | "wasted" | "adjust">("purchase");
  const [note, setNote] = useState("");
  const { pending, run } = useAction();
  return (
    <>
      <button className={cn(btn.ghost, btn.sm)} onClick={() => setOpen(true)}>Update</button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Stock: ${name}`}>
        <div className="grid grid-cols-4 gap-2" role="group" aria-label="Reason">
          {(["purchase", "consumed", "wasted", "adjust"] as const).map((r) => (
            <button key={r} type="button" aria-pressed={reason === r} onClick={() => setReason(r)} className={cn("rounded-xl border py-2 text-xs font-bold capitalize", reason === r && "border-amber-400 bg-amber-400/15")}>{r}</button>
          ))}
        </div>
        <label className="label mt-4" htmlFor="stock-qty">Quantity ({unit}){reason === "adjust" ? " — use negative to reduce" : ""}</label>
        <input id="stock-qty" type="number" step="0.1" value={qty} onChange={(e) => setQty(e.target.value)} className="input" />
        <label className="label mt-4" htmlFor="stock-note">Note</label>
        <input id="stock-note" value={note} onChange={(e) => setNote(e.target.value)} className="input" placeholder="Vendor, batch, reason…" />
        <button disabled={pending} onClick={() => run(() => stockAction(itemId, Number(qty), reason, note), (ok) => ok && setOpen(false))} className={cn(btn.primary, "mt-4 w-full")}>Save</button>
      </Modal>
    </>
  );
}

export function AddItemButton() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(addInventoryItemAction, null);
  useFormToast(state);
  useEffect(() => { if (state?.ok) setOpen(false); }, [state]);
  return (
    <>
      <button className={btn.primary} onClick={() => setOpen(true)}><PackagePlus className="h-4 w-4" /> Add item</button>
      <Modal open={open} onClose={() => setOpen(false)} title="New inventory item">
        <form action={action} className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><label className="label" htmlFor="f-name">Name</label><input id="f-name" name="name" className="input" required /></div>
          <div><label className="label" htmlFor="f-category">Category</label><input id="f-category" name="category" className="input" defaultValue="Vegetables" /></div>
          <div><label className="label" htmlFor="f-unit">Unit</label><select id="f-unit" name="unit" className="input"><option>kg</option><option>L</option><option>pcs</option></select></div>
          <div><label className="label" htmlFor="f-qty">In stock</label><input id="f-qty" name="qty" type="number" step="0.1" className="input" /></div>
          <div><label className="label" htmlFor="f-minQty">Minimum (alert below)</label><input id="f-minQty" name="minQty" type="number" step="0.1" className="input" /></div>
          <div className="col-span-2"><label className="label" htmlFor="f-cost">Cost per unit (₹)</label><input id="f-cost" name="cost" type="number" step="0.1" className="input" /></div>
          <button disabled={pending} className={cn(btn.primary, "col-span-2")}>Add</button>
        </form>
      </Modal>
    </>
  );
}

/* ───────── complaint handling (admin + warden) ───────── */

export function ComplaintActions({ id, status, dispute, refunded, suggestedReply }: { id: string; status: ComplaintStatus; dispute: boolean; refunded: boolean; suggestedReply?: string }) {
  const [open, setOpen] = useState(false);
  const [st, setSt] = useState<ComplaintStatus>(status === "open" ? "in_progress" : status);
  const [remark, setRemark] = useState("");
  const [refund, setRefund] = useState(false);
  const { pending, run } = useAction();
  return (
    <>
      <button className={cn(btn.primary, btn.sm)} onClick={() => setOpen(true)}>Respond</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Update complaint">
        <p className="label" id="complaint-status">Status</p>
        <div className="grid grid-cols-4 gap-2" role="group" aria-labelledby="complaint-status">
          {(["open", "in_progress", "resolved", "escalated"] as ComplaintStatus[]).map((s) => (
            <button key={s} type="button" aria-pressed={st === s} onClick={() => setSt(s)} className={cn("rounded-xl border py-2 text-[11px] font-bold capitalize", st === s && "border-amber-400 bg-amber-400/15")}>{s.replace("_", " ")}</button>
          ))}
        </div>
        <div className="mt-4 flex items-end justify-between gap-2">
          <label className="label mb-0" htmlFor="complaint-remark">Remark (visible to the student)</label>
          {suggestedReply && (
            <button type="button" onClick={() => setRemark(suggestedReply)} className="text-xs font-bold text-violet-700 underline-offset-2 hover:underline dark:text-violet-300">
              ✦ Use suggested reply
            </button>
          )}
        </div>
        <textarea id="complaint-remark" value={remark} onChange={(e) => setRemark(e.target.value)} className="input mt-1 h-24" maxLength={1000} />
        {dispute && !refunded && (
          <label className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm font-semibold">
            <input type="checkbox" checked={refund} onChange={(e) => setRefund(e.target.checked)} /> Uphold dispute & refund the charge to the wallet
          </label>
        )}
        <button disabled={pending} onClick={() => run(() => updateComplaintAction(id, st, remark, refund), (ok) => ok && setOpen(false))} className={cn(btn.primary, "mt-4 w-full")}>Save</button>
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

export function ExpenseForm({ today }: { today: string }) {
  const { pending, run } = useAction();
  const [cat, setCat] = useState<Expense["category"]>("groceries");
  const [amt, setAmt] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(today);
  return (
    <div className="grid gap-3 sm:grid-cols-5">
      <select value={cat} onChange={(e) => setCat(e.target.value as Expense["category"])} className="input">
        {["groceries", "staff", "utilities", "maintenance", "gas", "other"].map((c) => <option key={c}>{c}</option>)}
      </select>
      <input type="number" value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="Amount ₹" className="input" />
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note" className="input" />
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
      <button disabled={pending} onClick={() => run(() => expenseAction(cat, Number(amt), note, date), (ok) => { if (ok) { setAmt(""); setNote(""); } })} className={btn.primary}>Add expense</button>
    </div>
  );
}

/* ───────── settings ───────── */

export function SettingsForm({ children }: { children: React.ReactNode }) {
  const [state, action, pending] = useActionState(settingsAction, null);
  useFormToast(state);
  return (
    <form action={action}>
      {children}
      <button disabled={pending} className={cn(btn.primary, "mt-5")}>Save settings</button>
    </form>
  );
}

export function BroadcastForm() {
  const { pending, run } = useAction();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  return (
    <div className="space-y-3">
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="input" />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message to all students" className="input h-20" />
      <button disabled={pending} onClick={() => run(() => broadcastAction(title, body), (ok) => { if (ok) { setTitle(""); setBody(""); } })} className={btn.dark}><Send className="h-4 w-4" /> Send announcement</button>
    </div>
  );
}

export function ResetButton() {
  const { pending, run } = useAction();
  return (
    <button disabled={pending} onClick={() => confirm("Reset ALL data to the demo seed? This cannot be undone.") && run(() => resetDemoAction())} className={btn.danger}>
      <RotateCcw className="h-4 w-4" /> Reset demo data
    </button>
  );
}
