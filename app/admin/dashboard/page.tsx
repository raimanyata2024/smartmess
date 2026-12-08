import Link from "next/link";
import { Users2, IndianRupee, Trash2, AlertCircle, Package, ScanLine, Brain } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { currentOrNextSlot, dailySeries, finance, forecast, insights, plannedHeadcount, servedCount } from "@/lib/logic";
import { addDays, fmtSlotTime, localTime, prettyDate, today } from "@/lib/time";
import { Badge, Card, CardHeader, PageHeader, Progress, StatCard, btn } from "@/components/ui";
import { MultiLine, StackedBars } from "@/components/charts";
import { SLOTS } from "@/lib/types";
import { cap, cn, inr } from "@/lib/utils";

export default async function AdminDashboard() {
  const u = await requireUser(["admin"]);
  const d = db();
  const t = today();
  const fin = finance();
  const series = dailySeries(14);
  const next = currentOrNextSlot();
  const servedToday = d.scans.filter((s) => s.date === t).length;
  const revenueToday = d.txns.filter((x) => x.type === "meal" && x.at.slice(0, 10) >= addDays(t, -1) && d.scans.find((s) => s.id === x.scanId)?.date === t).reduce((s, x) => s - x.amount, 0);
  const open = d.complaints.filter((c) => c.status !== "resolved");
  const low = d.inventory.filter((i) => i.qty < i.minQty);
  const tmr = forecast(addDays(t, 1));
  const recent = [...d.scans].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
  const tips = insights().slice(0, 3);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Mess operations" title={`Welcome back, ${u.name.split(" ")[0]}`} subtitle={`${d.settings.messName} • ${prettyDate(t)}`} right={<Link href="/admin/scanner" className={btn.green}><ScanLine className="h-4 w-4" /> Open scanner</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Served today" value={servedToday} icon={<Users2 className="h-4 w-4" />} sub={`${d.users.filter((x) => x.role === "student").length} registered students`} />
        <StatCard label="Income this month" value={inr(fin.income)} icon={<IndianRupee className="h-4 w-4" />} tone="green" sub={`Today's wallet charges ${inr(revenueToday)}`} />
        <StatCard label="Wastage this month" value={`${fin.wastagePct}%`} icon={<Trash2 className="h-4 w-4" />} tone={fin.wastagePct > 12 ? "red" : "green"} sub={`${fin.leftover} kg of ${fin.prepared} kg cooked`} />
        <StatCard label="Open complaints" value={open.length} icon={<AlertCircle className="h-4 w-4" />} tone="red" sub={`${open.filter((c) => c.status === "escalated").length} escalated • ${low.length} low-stock items`} />
      </div>
      <Card>
        <CardHeader title="Today's meal slots" subtitle="Planned (registered − cancelled) vs actually served" />
        <div className="grid gap-4 p-5 pt-1 sm:grid-cols-2 xl:grid-cols-4">
          {SLOTS.map((s) => {
            const p = plannedHeadcount(t, s);
            const served = servedCount(t, s);
            const c = d.settings.slots[s];
            return (
              <div key={s} className={cn("rounded-2xl border p-4", next.date === t && next.slot === s && "border-amber-400")}>
                <div className="flex items-center justify-between"><p className="font-black">{cap(s)}</p><span className="text-[11px] text-muted-foreground">{fmtSlotTime(c.start)}–{fmtSlotTime(c.end)}</span></div>
                <p className="mt-2 text-2xl font-black">{served} <span className="text-sm text-muted-foreground">/ {p.planned} planned</span></p>
                <Progress value={(served / Math.max(1, p.planned)) * 100} tone="green" />
                <p className="mt-2 text-[11px] text-muted-foreground">{p.optedOut} cancelled • tomorrow forecast {tmr.find((f) => f.slot === s)?.cook}</p>
              </div>
            );
          })}
        </div>
      </Card>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Meals served & wallet revenue" subtitle="Last 14 days" />
          <div className="px-2 pb-4"><MultiLine data={series} x="date" lines={[{ key: "served", name: "Meals served", color: "#fbbf24" }, { key: "revenue", name: "Wallet revenue ₹", color: "#10b981" }]} /></div>
        </Card>
        <Card>
          <CardHeader title="Cooked vs wasted (kg)" subtitle="Last 14 days" right={<Link href="/admin/food-records" className="text-xs font-bold text-amber-500">Log record →</Link>} />
          <div className="px-2 pb-4"><StackedBars data={series} x="date" bars={[{ key: "prepared", name: "Cooked", color: "#64748b" }, { key: "leftover", name: "Wasted", color: "#f43f5e" }]} /></div>
        </Card>
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Latest scans" right={<Link href="/admin/scanner" className="text-xs font-bold text-amber-500">Scanner →</Link>} />
          <table className="w-full">
            <thead className="border-y bg-muted/40"><tr><th className="table-head">Student</th><th className="table-head">Meal</th><th className="table-head">Time</th><th className="table-head">Charge</th></tr></thead>
            <tbody className="divide-y">
              {recent.map((s) => (
                <tr key={s.id}><td className="table-cell font-semibold">{d.users.find((x) => x.id === s.userId)?.name}</td><td className="table-cell">{cap(s.slot)} • {prettyDate(s.date)}</td><td className="table-cell">{localTime(s.at)}</td><td className="table-cell">{s.charge ? `₹${s.charge}` : <Badge tone="blue">Plan</Badge>}</td></tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card>
          <CardHeader title="Smart insights" right={<Link href="/admin/insights" className="text-xs font-bold text-amber-500">All →</Link>} />
          <div className="space-y-3 px-5 pb-5">
            {tips.map((i) => (
              <div key={i.title} className="rounded-xl border p-3">
                <p className="flex items-center gap-2 text-sm font-bold"><Brain className="h-4 w-4 text-violet-500" /> {i.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{i.detail}</p>
              </div>
            ))}
            {low.length > 0 && <Link href="/admin/inventory" className="flex items-center gap-2 rounded-xl bg-rose-500/10 p-3 text-xs font-bold text-rose-500"><Package className="h-4 w-4" /> {low.length} items below minimum stock</Link>}
          </div>
        </Card>
      </div>
    </div>
  );
}
