"use client";

import { useActionState, useEffect, useState } from "react";
import { PackagePlus } from "lucide-react";
import { Modal, useAction } from "./client-ui";
import { btn } from "./ui";
import { cn } from "@/lib/utils";
import { useFormToast } from "./use-form-toast";
import { addInventoryItemAction, stockAction } from "@/app/actions";

/* ───────── inventory ───────── */

/** Opens the form to record a stock movement for one item. */
export function StockButton({ itemId, name, unit }: { itemId: string; name: string; unit: string }) {
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState<"purchase" | "consumed" | "wasted" | "adjust">("purchase");
  const [note, setNote] = useState("");
  const { pending, run } = useAction();
  return (
    <>
      <button className={cn(btn.ghost, btn.sm)} onClick={() => setOpen(true)}>
        Update
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Stock: ${name}`}>
        <div className="grid grid-cols-4 gap-2" role="group" aria-label="Reason">
          {(["purchase", "consumed", "wasted", "adjust"] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={reason === r}
              onClick={() => setReason(r)}
              className={cn("rounded-xl border py-2 text-xs font-bold capitalize", reason === r && "border-amber-400 bg-amber-400/15")}
            >
              {r}
            </button>
          ))}
        </div>
        <label className="label mt-4" htmlFor="stock-qty">
          Quantity ({unit}){reason === "adjust" ? " — use negative to reduce" : ""}
        </label>
        <input id="stock-qty" type="number" step="0.1" value={qty} onChange={(e) => setQty(e.target.value)} className="input" />
        <label className="label mt-4" htmlFor="stock-note">
          Note
        </label>
        <input
          id="stock-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="input"
          placeholder="Vendor, batch, reason…"
        />
        <button
          disabled={pending}
          onClick={() =>
            run(
              () => stockAction(itemId, Number(qty), reason, note),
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

/** Opens the form to add a new inventory item. */
export function AddItemButton() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(addInventoryItemAction, null);
  useFormToast(state);
  useEffect(() => {
    if (state?.ok) setOpen(false);
  }, [state]);
  return (
    <>
      <button className={btn.primary} onClick={() => setOpen(true)}>
        <PackagePlus className="h-4 w-4" /> Add item
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="New inventory item">
        <form action={action} className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="label" htmlFor="f-name">
              Name
            </label>
            <input id="f-name" name="name" className="input" required />
          </div>
          <div>
            <label className="label" htmlFor="f-category">
              Category
            </label>
            <input id="f-category" name="category" className="input" defaultValue="Vegetables" />
          </div>
          <div>
            <label className="label" htmlFor="f-unit">
              Unit
            </label>
            <select id="f-unit" name="unit" className="input">
              <option>kg</option>
              <option>L</option>
              <option>pcs</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="f-qty">
              In stock
            </label>
            <input id="f-qty" name="qty" type="number" step="0.1" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="f-minQty">
              Minimum (alert below)
            </label>
            <input id="f-minQty" name="minQty" type="number" step="0.1" className="input" />
          </div>
          <div className="col-span-2">
            <label className="label" htmlFor="f-cost">
              Cost per unit (₹)
            </label>
            <input id="f-cost" name="cost" type="number" step="0.1" className="input" />
          </div>
          <button disabled={pending} className={cn(btn.primary, "col-span-2")}>
            Add
          </button>
        </form>
      </Modal>
    </>
  );
}
