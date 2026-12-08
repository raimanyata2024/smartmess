/** Panels of the admin dashboard below the headline numbers. */
import Link from "next/link";
import { Package, Brain } from "lucide-react";
import { db } from "@/lib/db";
import { currentOrNextSlot, dailySeries, forecast, insights, plannedHeadcount, servedCount } from "@/lib/logic";
import { addDays, fmtSlotTime, localTime, prettyDate, today } from "@/lib/time";
import { Badge, Card, CardHeader, Progress } from "@/components/ui";
import { MultiLine, StackedBars } from "@/components/charts";
import { SLOTS } from "@/lib/types";
import { cap, cn } from "@/lib/utils";

/** Each of today's four slots: served so far against the planned headcount, plus tomorrow's forecast. */
export function SlotBoard() {
  const d = db();
  const t = today();
  const next = currentOrNextSlot();
  const tmr = forecast(addDays(t, 1));
  return (
    <Card>
      <CardHeader title="Today's meal slots" subtitle="Planned (registered − cancelled) vs actually served" />
      <div className="grid gap-4 p-5 pt-1 sm:grid-cols-2 xl:grid-cols-4">
        {SLOTS.map((s) => {
          const p = plannedHeadcount(t, s);
          const served = servedCount(t, s);
          const c = d.settings.slots[s];
          return (
            <div key={s} className={cn("rounded-2xl border p-4", next.date === t && next.slot === s && "border-amber-400")}>
              <div className="flex items-center justify-between">
                <h3 className="font-black">{cap(s)}</h3>
                <span className="text-[11px] text-muted-foreground">
                  {fmtSlotTime(c.start)}–{fmtSlotTime(c.end)}
                </span>
              </div>
              <p className="mt-2 text-2xl font-black">
                {served} <span className="text-sm text-muted-foreground">/ {p.planned} planned</span>
              </p>
              <Progress value={(served / Math.max(1, p.planned)) * 100} tone="green" />
              <p className="mt-2 text-[11px] text-muted-foreground">
                {p.optedOut} cancelled • tomorrow forecast {tmr.find((f) => f.slot === s)?.cook}
              </p>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/** Two 14-day trend charts: meals and revenue, cooked and wasted. */
export function TrendCharts({ series }: { series: ReturnType<typeof dailySeries> }) {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader title="Meals served & wallet revenue" subtitle="Last 14 days" />
        <div className="px-2 pb-4">
          <MultiLine
            data={series}
            x="date"
            lines={[
              { key: "served", name: "Meals served", color: "#fbbf24" },
              { key: "revenue", name: "Wallet revenue ₹", color: "#10b981" },
            ]}
          />
        </div>
      </Card>
      <Card>
        <CardHeader
          title="Cooked vs wasted (kg)"
          subtitle="Last 14 days"
          right={
            <Link href="/admin/food-records" className="text-xs font-bold text-amber-500">
              Log record →
            </Link>
          }
        />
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
    </div>
  );
}

/** The eight most recent scans at the gate. */
export function LatestScans() {
  const d = db();
  const recent = [...d.scans].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
  return (
    <Card className="xl:col-span-2">
      <CardHeader
        title="Latest scans"
        right={
          <Link href="/admin/scanner" className="text-xs font-bold text-amber-500">
            Scanner →
          </Link>
        }
      />
      <table className="w-full">
        <thead className="border-y bg-muted/40">
          <tr>
            <th className="table-head">Student</th>
            <th className="table-head">Meal</th>
            <th className="table-head">Time</th>
            <th className="table-head">Charge</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {recent.map((s) => (
            <tr key={s.id}>
              <td className="table-cell font-semibold">{d.users.find((x) => x.id === s.userId)?.name}</td>
              <td className="table-cell">
                {cap(s.slot)} • {prettyDate(s.date)}
              </td>
              <td className="table-cell">{localTime(s.at)}</td>
              <td className="table-cell">{s.charge ? `₹${s.charge}` : <Badge tone="blue">Plan</Badge>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

/** Top three insights and a low-stock warning. */
export function InsightsCard({ lowCount }: { lowCount: number }) {
  const tips = insights().slice(0, 3);
  return (
    <Card>
      <CardHeader
        title="Smart insights"
        right={
          <Link href="/admin/insights" className="text-xs font-bold text-amber-500">
            All →
          </Link>
        }
      />
      <div className="space-y-3 px-5 pb-5">
        {tips.map((i) => (
          <div key={i.title} className="rounded-xl border p-3">
            <h3 className="flex items-center gap-2 text-sm font-bold">
              <Brain className="h-4 w-4 text-violet-500" /> {i.title}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">{i.detail}</p>
          </div>
        ))}
        {lowCount > 0 && (
          <Link href="/admin/inventory" className="flex items-center gap-2 rounded-xl bg-rose-500/10 p-3 text-xs font-bold text-rose-500">
            <Package className="h-4 w-4" /> {lowCount} items below minimum stock
          </Link>
        )}
      </div>
    </Card>
  );
}
