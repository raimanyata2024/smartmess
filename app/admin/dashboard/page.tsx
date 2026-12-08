import Link from "next/link";
import { Users2, IndianRupee, Trash2, AlertCircle, ScanLine } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dailySeries, finance } from "@/lib/logic";
import { addDays, prettyDate, today } from "@/lib/time";
import { PageHeader, StatCard, btn } from "@/components/ui";
import { inr } from "@/lib/utils";
import { InsightsCard, LatestScans, SlotBoard, TrendCharts } from "./_components/panels";

/** Admin home: today's numbers, slot progress, trends, latest scans and insights. */
export default async function AdminDashboard() {
  const u = await requireUser(["admin"]);
  const d = db();
  const t = today();
  const fin = finance();
  const servedToday = d.scans.filter((s) => s.date === t).length;
  const revenueToday = d.txns
    .filter((x) => x.type === "meal" && x.at.slice(0, 10) >= addDays(t, -1) && d.scans.find((s) => s.id === x.scanId)?.date === t)
    .reduce((s, x) => s - x.amount, 0);
  const open = d.complaints.filter((c) => c.status !== "resolved");
  const low = d.inventory.filter((i) => i.qty < i.minQty);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Mess operations"
        title={`Welcome back, ${u.name.split(" ")[0]}`}
        subtitle={`${d.settings.messName} • ${prettyDate(t)}`}
        right={
          <Link href="/admin/scanner" className={btn.green}>
            <ScanLine className="h-4 w-4" /> Open scanner
          </Link>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Served today"
          value={servedToday}
          icon={<Users2 className="h-4 w-4" />}
          sub={`${d.users.filter((x) => x.role === "student").length} registered students`}
        />
        <StatCard
          label="Income this month"
          value={inr(fin.income)}
          icon={<IndianRupee className="h-4 w-4" />}
          tone="green"
          sub={`Today's wallet charges ${inr(revenueToday)}`}
        />
        <StatCard
          label="Wastage this month"
          value={`${fin.wastagePct}%`}
          icon={<Trash2 className="h-4 w-4" />}
          tone={fin.wastagePct > 12 ? "red" : "green"}
          sub={`${fin.leftover} kg of ${fin.prepared} kg cooked`}
        />
        <StatCard
          label="Open complaints"
          value={open.length}
          icon={<AlertCircle className="h-4 w-4" />}
          tone="red"
          sub={`${open.filter((c) => c.status === "escalated").length} escalated • ${low.length} low-stock items`}
        />
      </div>
      <SlotBoard />
      <TrendCharts series={dailySeries(14)} />
      <div className="grid gap-6 xl:grid-cols-3">
        <LatestScans />
        <InsightsCard lowCount={low.length} />
      </div>
    </div>
  );
}
