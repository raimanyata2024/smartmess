import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { forecast, plannedHeadcount, servedCount, shoppingList } from "@/lib/logic";
import { addDays, prettyDate, today } from "@/lib/time";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { SLOTS, type Dish } from "@/lib/types";
import { cap, cn, inr } from "@/lib/utils";

/** Tomorrow's forecast per meal, the shopping list it implies, and today's headcount. */
export default async function Attendance() {
  await requireUser(["admin"]);
  const d = db();
  const t = today();
  const tmr = addDays(t, 1);
  const fc = forecast(tmr);
  const list = shoppingList(tmr);
  const toBuy = list.filter((x) => x.toBuy > 0);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Headcount & demand"
        title="Tomorrow's Forecast → Shopping List"
        subtitle={`Forecast for ${prettyDate(tmr)} blends the last 4 same-weekday turnouts (weights 0.4/0.3/0.2/0.1) with tomorrow's planned count, plus a 5% kitchen buffer. Then it multiplies by each dish's recipe to tell you what to buy.`}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {fc.map((f) => (
          <ForecastCard
            key={f.slot}
            f={f}
            tmr={tmr}
            dish={d.dishes.find((x) => x.id === d.menu.find((m) => m.date === tmr && m.slot === f.slot)?.dishId)}
          />
        ))}
      </div>
      <Card>
        <CardHeader
          title="Shopping list for tomorrow"
          subtitle={`${toBuy.length} items to order • estimated ${inr(toBuy.reduce((s, x) => s + x.cost, 0))}`}
          right={<Badge tone="green">Auto-generated</Badge>}
        />
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-y bg-muted/40">
              <tr>
                <th className="table-head">Ingredient</th>
                <th className="table-head">Needed tomorrow</th>
                <th className="table-head">In stock</th>
                <th className="table-head">Order (to keep minimum)</th>
                <th className="table-head">Est. cost</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {list.map((x) => (
                <tr key={x.item.id} className={cn(x.toBuy > 0 && "bg-amber-400/5")}>
                  <td className="table-cell font-semibold">{x.item.name}</td>
                  <td className="table-cell">
                    {x.required} {x.item.unit}
                  </td>
                  <td className="table-cell">
                    {x.inStock} {x.item.unit}
                  </td>
                  <td className="table-cell font-bold">
                    {x.toBuy > 0 ? (
                      <span className="text-amber-500">
                        {x.toBuy} {x.item.unit}
                      </span>
                    ) : (
                      <span className="text-emerald-500">Enough</span>
                    )}
                  </td>
                  <td className="table-cell">{x.cost ? inr(x.cost) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <TodayHeadcount t={t} />
    </div>
  );
}

/** How tomorrow's plate count for one meal was worked out, step by step. */
function ForecastCard({ f, tmr, dish }: { f: ReturnType<typeof forecast>[number]; tmr: string; dish?: Dish }) {
  return (
    <Card className="p-5">
      <p className="text-[11px] font-bold uppercase text-muted-foreground">
        {cap(f.slot)} • {dish?.emoji} {dish?.name}
      </p>
      <p className="mt-2 text-4xl font-black">
        {f.cook}
        <span className="ml-1 text-sm font-semibold text-muted-foreground">plates</span>
      </p>
      <dl className="mt-3 space-y-1 text-xs">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Past 4 {prettyDate(tmr).slice(0, 3)}s</dt>
          <dd className="font-mono">{f.history.join(" · ")}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Weighted avg</dt>
          <dd className="font-bold">{f.wma}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Planned (not cancelled)</dt>
          <dd className="font-bold">{f.planned}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Turnout-adjusted</dt>
          <dd className="font-bold">{f.adjusted}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Blend + 5% buffer</dt>
          <dd className="font-bold text-amber-500">
            {f.blended} → {f.cook}
          </dd>
        </div>
      </dl>
    </Card>
  );
}

/** Registered, cancelled, planned and served counts for each of today's meals. */
function TodayHeadcount({ t }: { t: string }) {
  return (
    <Card>
      <CardHeader title="Today's headcount" />
      <table className="w-full">
        <thead className="border-y bg-muted/40">
          <tr>
            <th className="table-head">Meal</th>
            <th className="table-head">Registered</th>
            <th className="table-head">Cancelled</th>
            <th className="table-head">Planned</th>
            <th className="table-head">Served so far</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {SLOTS.map((s) => {
            const p = plannedHeadcount(t, s);
            return (
              <tr key={s}>
                <td className="table-cell font-bold">{cap(s)}</td>
                <td className="table-cell">{p.students}</td>
                <td className="table-cell">{p.optedOut}</td>
                <td className="table-cell">{p.planned}</td>
                <td className="table-cell font-bold">{servedCount(t, s)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}
