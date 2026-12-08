import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dailySeries, finance } from "@/lib/logic";
import { prettyDate, today } from "@/lib/time";
import { Card, CardHeader, PageHeader, StatCard, Badge } from "@/components/ui";
import { FoodRecordForm } from "@/components/admin";
import { AreaTrend, StackedBars } from "@/components/charts";
import { SLOTS } from "@/lib/types";
import { cap, inr } from "@/lib/utils";

export default async function FoodRecords() {
  await requireUser(["admin"]);
  const d = db();
  const fin = finance();
  const series = dailySeries(21);
  const recs = [...d.foodRecords].sort((a, b) => (b.date + b.slot).localeCompare(a.date + a.slot)).slice(0, 40);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Wastage tracking"
        title="Food Records & Wastage"
        subtitle="Log cooked and leftover quantities after every meal. Wastage % = leftover ÷ cooked × 100."
      />
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Cooked this month" value={`${fin.prepared} kg`} />
        <StatCard label="Wasted" value={`${fin.leftover} kg`} tone="red" sub={`≈ ${inr(fin.wastageValue)} of food`} />
        <StatCard label="Wastage %" value={`${fin.wastagePct}%`} tone={fin.wastagePct > 12 ? "red" : "green"} sub="Target < 10%" />
        <StatCard label="Meals served" value={fin.mealsServed} tone="violet" />
      </div>
      <Card className="p-5">
        <h2 className="mb-3 font-bold">Log a meal record</h2>
        <FoodRecordForm date={today()} slots={SLOTS} />
      </Card>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Cooked vs wasted (kg)" subtitle="Last 21 days" />
          <div className="px-2 pb-4">
            <StackedBars
              data={series}
              x="date"
              bars={[
                { key: "prepared", name: "Cooked", color: "#64748b" },
                { key: "leftover", name: "Wasted", color: "#f43f5e" },
              ]}
            />
          </div>
        </Card>
        <Card>
          <CardHeader title="Wastage %" />
          <div className="px-2 pb-4">
            <AreaTrend data={series} x="date" y="wastage" color="#f43f5e" unit="%" height={260} />
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader title="Recent records" />
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-y bg-muted/40">
              <tr>
                <th className="table-head">Date</th>
                <th className="table-head">Meal</th>
                <th className="table-head">Served</th>
                <th className="table-head">Cooked</th>
                <th className="table-head">Leftover</th>
                <th className="table-head">Wastage</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {recs.map((r) => {
                const pct = (r.leftoverKg / r.preparedKg) * 100;
                return (
                  <tr key={r.id}>
                    <td className="table-cell">{prettyDate(r.date)}</td>
                    <td className="table-cell">{cap(r.slot)}</td>
                    <td className="table-cell">{r.served}</td>
                    <td className="table-cell">{r.preparedKg} kg</td>
                    <td className="table-cell">{r.leftoverKg} kg</td>
                    <td className="table-cell">
                      <Badge tone={pct > 15 ? "red" : pct > 10 ? "amber" : "green"}>{pct.toFixed(1)}%</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
