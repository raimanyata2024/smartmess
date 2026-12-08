import { finance, dailySeries } from "@/lib/logic";
import { db } from "@/lib/db";
import { Card, CardHeader, StatCard, Badge } from "./ui";
import { Donut, StackedBars, AreaTrend } from "./charts";
import { inr } from "@/lib/utils";
import { addDays, today, MONTHS } from "@/lib/time";

const CAT_COLORS: Record<string, string> = {
  staff: "#6366f1",
  groceries: "#10b981",
  gas: "#f59e0b",
  utilities: "#06b6d4",
  maintenance: "#f43f5e",
  other: "#94a3b8",
};

/** Public mess ledger: monthly income, expense and wastage, visible to every student. */
export function TransparencyBoard() {
  const t = today();
  const cur = finance();
  const prevMonth = addDays(t.slice(0, 8) + "01", -1).slice(0, 7);
  const prev = finance(prevMonth);
  const series = dailySeries(14);
  const d = db();
  const label = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={`Income • ${label(cur.month)}`}
          value={inr(cur.income)}
          tone="green"
          sub={`Plans ${inr(cur.subs)} + meal charges ${inr(cur.mealCharges)} − rebates ${inr(cur.rebates + cur.disputes)}`}
        />
        <StatCard label="Expenses" value={inr(cur.expense)} tone="red" sub={`Staff, groceries, gas, utilities`} />
        <StatCard
          label={cur.net >= 0 ? "Surplus" : "Deficit"}
          value={inr(Math.abs(cur.net))}
          tone={cur.net >= 0 ? "green" : "red"}
          sub={`Cost per meal served: ${inr(cur.costPerMeal)}`}
        />
        <StatCard
          label="Food wasted"
          value={`${cur.leftover} kg`}
          tone="amber"
          sub={`${cur.wastagePct}% of ${cur.prepared} kg cooked • ≈ ${inr(cur.wastageValue)}`}
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title="Where the money goes" subtitle={label(cur.month)} />
          <div className="px-2 pb-4">
            <Donut
              data={Object.entries(cur.byCat).map(([k, v]) => ({
                name: k[0].toUpperCase() + k.slice(1),
                value: v,
                color: CAT_COLORS[k] ?? "#94a3b8",
              }))}
            />
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Cooked vs wasted (kg), last 14 days" subtitle="Logged by the kitchen after every meal" />
          <div className="px-2 pb-4">
            <StackedBars
              data={series}
              x="date"
              bars={[
                { key: "prepared", name: "Cooked (kg)", color: "#64748b" },
                { key: "leftover", name: "Wasted (kg)", color: "#f43f5e" },
              ]}
            />
          </div>
        </Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Wastage %" subtitle="Lower is better — target under 10%" />
          <div className="px-2 pb-4">
            <AreaTrend data={series} x="date" y="wastage" color="#f43f5e" unit="%" />
          </div>
        </Card>
        <Card>
          <CardHeader title="Month on month" />
          <table className="w-full text-sm">
            <thead className="border-y bg-muted/40">
              <tr>
                <th className="table-head">
                  <span className="sr-only">Item</span>
                </th>
                <th className="table-head">{label(prev.month)}</th>
                <th className="table-head">{label(cur.month)} (so far)</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {[
                ["Income", inr(prev.income), inr(cur.income)],
                ["Expenses", inr(prev.expense), inr(cur.expense)],
                ["Net", inr(prev.net), inr(cur.net)],
                ["Meals served", prev.mealsServed, cur.mealsServed],
                ["Food wasted", `${prev.leftover} kg (${prev.wastagePct}%)`, `${cur.leftover} kg (${cur.wastagePct}%)`],
                ["Rebates paid to students", inr(prev.rebates), inr(cur.rebates)],
              ].map(([k, a, b]) => (
                <tr key={String(k)}>
                  <td className="table-cell font-semibold">{k}</td>
                  <td className="table-cell">{a}</td>
                  <td className="table-cell font-bold">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-5 py-3 text-[11px] text-muted-foreground">
            Figures are computed live from the mess ledger ({d.txns.length} wallet transactions, {d.expenses.length} expense entries).{" "}
            <Badge tone="green">Audited</Badge>
          </p>
        </Card>
      </div>
    </div>
  );
}
