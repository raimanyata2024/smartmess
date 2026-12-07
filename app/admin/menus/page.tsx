import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { avgRating } from "@/lib/logic";
import { addDays, prettyDate, today } from "@/lib/time";
import { Card, CardHeader, PageHeader, Badge } from "@/components/ui";
import { AddDishButton, MenuCell } from "@/components/admin";
import { SLOTS } from "@/lib/types";
import { cap } from "@/lib/utils";

export default async function Menus() {
  await requireUser(["admin"]);
  const d = db();
  const t = today();
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i));
  const dishes = d.dishes.map((x) => ({ id: x.id, name: x.name, emoji: x.emoji }));
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Menu planning" title="7-Day Rolling Menu" subtitle="Change any slot — all students get a notification instantly." right={<AddDishButton />} />
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead className="border-b bg-muted/40"><tr><th className="table-head">Day</th>{SLOTS.map((s) => <th key={s} className="table-head">{cap(s)}</th>)}</tr></thead>
          <tbody className="divide-y">
            {days.map((day) => (
              <tr key={day}>
                <td className="table-cell whitespace-nowrap font-bold">{prettyDate(day)}{day === t && <Badge tone="amber" className="ml-2">Today</Badge>}</td>
                {SLOTS.map((s) => {
                  const m = d.menu.find((x) => x.date === day && x.slot === s);
                  return <td key={s} className="table-cell align-top"><MenuCell date={day} slot={s} dishId={m?.dishId ?? dishes[0].id} special={!!m?.special} dishes={dishes} /></td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card>
        <CardHeader title={`Dish library (${d.dishes.length})`} subtitle="Ratings from verified diners" />
        <div className="grid gap-3 p-5 pt-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {d.dishes.map((x) => (
            <div key={x.id} className="flex items-center gap-3 rounded-xl border p-3">
              {x.image ? <img src={x.image} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover object-[center_30%]" /> : <span className="text-3xl">{x.emoji}</span>}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{x.name}</p>
                <p className="text-[11px] text-muted-foreground">{x.veg ? "Veg" : "Non-veg"} • {x.kcal} kcal • ★ {avgRating(x.id)} • {x.ingredients.length} ingredients</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
