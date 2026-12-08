"use client";

import { useActionState, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Modal, useAction } from "./client-ui";
import { btn } from "./ui";
import { cn } from "@/lib/utils";
import { useFormToast } from "./use-form-toast";
import { addDishAction, foodRecordAction, setMenuAction } from "@/app/actions";
import type { Slot } from "@/lib/types";
import type { Photo } from "@/lib/image-library";
import { AutoPhotoField } from "./photo-picker";

/* ───────── menu cell ───────── */

/** Dish picker and chef's-special toggle for one meal in the weekly menu grid. */
export function MenuCell({
  date,
  slot,
  dishId,
  special,
  dishes,
}: {
  date: string;
  slot: Slot;
  dishId: string;
  special: boolean;
  dishes: { id: string; name: string; emoji: string }[];
}) {
  const { pending, run } = useAction();
  const [val, setVal] = useState(dishId);
  const [sp, setSp] = useState(special);
  const dirty = val !== dishId || sp !== special;
  return (
    <div className="space-y-1.5">
      <select
        value={val}
        onChange={(e) => setVal(e.target.value)}
        aria-label={`Dish for ${slot} on ${date}`}
        className="input !px-2 !py-1.5 text-xs"
      >
        {dishes.map((d) => (
          <option key={d.id} value={d.id}>
            {d.emoji} {d.name}
          </option>
        ))}
      </select>
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <input type="checkbox" checked={sp} onChange={(e) => setSp(e.target.checked)} /> Special
        </label>
        {dirty && (
          <button disabled={pending} onClick={() => run(() => setMenuAction(date, slot, val, sp))} className={cn(btn.primary, btn.sm)}>
            Save
          </button>
        )}
      </div>
    </div>
  );
}

/** Opens the form to add a new dish with a photo. */
export function AddDishButton({ photos }: { photos: Photo[] }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [state, action, pending] = useActionState(addDishAction, null);
  useFormToast(state);
  useEffect(() => {
    if (state?.ok) {
      setOpen(false);
      setName("");
    }
  }, [state]);
  return (
    <>
      <button className={btn.primary} onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> Add dish
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Add a dish to the library">
        <form action={action} className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="label" htmlFor="f-name">
              Name
            </label>
            <input
              id="f-name"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
              required
              placeholder="e.g. Hyderabadi Chicken Biryani"
            />
          </div>
          <AutoPhotoField name={name} photos={photos} />
          <div className="col-span-2">
            <label className="label" htmlFor="f-description">
              Description
            </label>
            <textarea id="f-description" name="description" className="input h-20" />
          </div>
          <div>
            <label className="label" htmlFor="f-emoji">
              Emoji
            </label>
            <input id="f-emoji" name="emoji" className="input" defaultValue="🍽️" />
          </div>
          <div>
            <label className="label" htmlFor="f-veg">
              Type
            </label>
            <select id="f-veg" name="veg" className="input">
              <option value="veg">Veg</option>
              <option value="nonveg">Non-veg</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="f-kcal">
              Calories
            </label>
            <input id="f-kcal" name="kcal" type="number" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="f-protein">
              Protein (g)
            </label>
            <input id="f-protein" name="protein" type="number" className="input" />
          </div>
          <button disabled={pending} className={cn(btn.primary, "col-span-2")}>
            Add dish
          </button>
        </form>
      </Modal>
    </>
  );
}

/* ───────── food record ───────── */

/** Inline form to log cooked and leftover kilograms for a meal. */
export function FoodRecordForm({ date, slots }: { date: string; slots: Slot[] }) {
  const { pending, run } = useAction();
  const [d, setD] = useState(date);
  const [slot, setSlot] = useState<Slot>(slots[0] ?? "lunch");
  const [prep, setPrep] = useState("");
  const [left, setLeft] = useState("");
  return (
    <div className="grid gap-3 sm:grid-cols-5">
      <input type="date" aria-label="Date" value={d} onChange={(e) => setD(e.target.value)} className="input" />
      <select aria-label="Meal" value={slot} onChange={(e) => setSlot(e.target.value as Slot)} className="input">
        {(["breakfast", "lunch", "snacks", "dinner"] as Slot[]).map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <input
        type="number"
        step="0.1"
        placeholder="Prepared (kg)"
        aria-label="Prepared (kg)"
        value={prep}
        onChange={(e) => setPrep(e.target.value)}
        className="input"
      />
      <input
        type="number"
        step="0.1"
        placeholder="Leftover (kg)"
        aria-label="Leftover (kg)"
        value={left}
        onChange={(e) => setLeft(e.target.value)}
        className="input"
      />
      <button
        disabled={pending}
        onClick={() =>
          run(
            () => foodRecordAction(d, slot, Number(prep), Number(left)),
            (ok) => {
              if (ok) {
                setPrep("");
                setLeft("");
              }
            },
          )
        }
        className={btn.primary}
      >
        Log record
      </button>
    </div>
  );
}
