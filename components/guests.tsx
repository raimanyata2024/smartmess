"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { useAction } from "./client-ui";
import { btn } from "./ui";
import { bookGuestAction, cancelGuestAction } from "@/app/actions";
import { cn } from "@/lib/utils";
import type { Slot } from "@/lib/types";

/** Form to book a guest meal for a chosen day and meal. */
export function GuestForm({
  days,
  prices,
  defaultSlot,
}: {
  days: { date: string; label: string }[];
  prices: Record<Slot, number>;
  defaultSlot: Slot;
}) {
  const [name, setName] = useState("");
  const [date, setDate] = useState(days[0]?.date ?? "");
  const [slot, setSlot] = useState<Slot>(defaultSlot);
  const { pending, run } = useAction();
  return (
    <form
      className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => bookGuestAction(name, date, slot),
          (ok) => ok && setName(""),
        );
      }}
    >
      <div>
        <label className="label" htmlFor="guest-name">
          Guest&apos;s name
        </label>
        <input
          id="guest-name"
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Meena Sharma"
          maxLength={60}
          required
          autoComplete="off"
        />
      </div>
      <div>
        <label className="label" htmlFor="guest-date">
          Day
        </label>
        <select id="guest-date" className="input" value={date} onChange={(e) => setDate(e.target.value)}>
          {days.map((d) => (
            <option key={d.date} value={d.date}>
              {d.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="guest-slot">
          Meal
        </label>
        <select id="guest-slot" className="input capitalize" value={slot} onChange={(e) => setSlot(e.target.value as Slot)}>
          {(Object.keys(prices) as Slot[]).map((s) => (
            <option key={s} value={s}>
              {s} · ₹{prices[s]}
            </option>
          ))}
        </select>
      </div>
      <button disabled={pending} className={cn(btn.primary, "h-[42px]")}>
        <UserPlus className="h-4 w-4" /> Book &amp; pay ₹{prices[slot]}
      </button>
    </form>
  );
}

/** Cancels one guest booking after confirmation. */
export function CancelGuestButton({ id, name }: { id: string; name: string }) {
  const { pending, run } = useAction();
  return (
    <button
      disabled={pending}
      onClick={() => run(() => cancelGuestAction(id))}
      className={cn(btn.ghost, btn.sm)}
      aria-label={`Cancel guest pass for ${name}`}
    >
      Cancel &amp; refund
    </button>
  );
}
