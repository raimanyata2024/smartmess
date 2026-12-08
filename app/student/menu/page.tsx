import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { avgRating, cutoffPassed, hasActivePlan, isOptedOut, menuFor } from "@/lib/logic";
import { addDays, prettyDate, fmtSlotTime, today, DAY_NAMES, weekday } from "@/lib/time";
import { Card, PageHeader, Badge } from "@/components/ui";
import { DishCard } from "@/components/dish-card";
import { MealToggle } from "@/components/student";
import { cap, cn } from "@/lib/utils";

export default async function MenuPage({ searchParams }: { searchParams: Promise<{ day?: string; diet?: string }> }) {
  const u = await requireUser(["student"]);
  const sp = await searchParams;
  const d = db();
  const t = today();
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i));
  const sel = sp.day && days.includes(sp.day) ? sp.day : t;
  const diet = sp.diet ?? "all";
  const subscribed = hasActivePlan(u, sel);
  const items = menuFor(sel).filter((m) => m.dish && (diet === "all" || (diet === "veg" ? m.dish.veg : !m.dish.veg)));
  return (
    <div>
      <PageHeader
        eyebrow="Weekly food explorer"
        title={`${d.settings.messName} • Weekly Schedule`}
        subtitle="Browse the next 7 days and set Eat / Skip for each meal before its cutoff. Cancelling early cuts waste — and monthly-plan students get money back."
      />
      <div className="mb-5 flex flex-wrap gap-2">
        {days.map((day) => (
          <Link
            key={day}
            href={`?day=${day}&diet=${diet}`}
            className={cn(
              "rounded-2xl border px-4 py-2.5 text-center",
              day === sel ? "border-amber-400 bg-amber-400 text-slate-950" : "hover:bg-muted",
            )}
          >
            <p className="text-xs font-black">{DAY_NAMES[weekday(day)]}</p>
            <p className="text-[11px] font-semibold opacity-80">{prettyDate(day).split(", ")[1]}</p>
          </Link>
        ))}
      </div>
      <div className="mb-6 flex gap-2">
        {["all", "veg", "nonveg"].map((x) => (
          <Link
            key={x}
            href={`?day=${sel}&diet=${x}`}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-bold",
              diet === x ? "border-emerald-500 bg-emerald-500/15 text-emerald-500" : "",
            )}
          >
            {x === "all" ? "All" : x === "veg" ? "Veg only" : "Non-veg"}
          </Link>
        ))}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {items.map(({ slot, dish, entry }) => {
          if (!dish) return null;
          const c = d.settings.slots[slot];
          return (
            <Card key={slot} className="p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-black">
                    {cap(slot)} {entry?.special && <Badge tone="violet">Chef&apos;s special</Badge>}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {fmtSlotTime(c.start)} – {fmtSlotTime(c.end)} • Cutoff {fmtSlotTime(c.cutoff)}
                    {sel !== t ? "" : ""}
                  </p>
                </div>
                <MealToggle
                  date={sel}
                  slot={slot}
                  eating={!isOptedOut(u.id, sel, slot)}
                  locked={cutoffPassed(sel, slot)}
                  rebate={subscribed ? d.settings.skipRebate[slot] : 0}
                  cutoffLabel={fmtSlotTime(c.cutoff)}
                  compact
                />
              </div>
              <DishCard dish={dish} slot={slot} rating={avgRating(dish.id)} time={`${fmtSlotTime(c.start)} – ${fmtSlotTime(c.end)}`} />
            </Card>
          );
        })}
      </div>
    </div>
  );
}
