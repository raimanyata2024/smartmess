import { Download } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { finance } from "@/lib/logic";
import { prettyDateTime, today, monthKey, dateKey } from "@/lib/time";
import { Badge, Card, CardHeader, PageHeader, StatCard, btn } from "@/components/ui";
import { ExpenseForm } from "@/components/admin";
import { TransparencyBoard } from "@/components/transparency";
import { Donut } from "@/components/charts";
import { cn, inr } from "@/lib/utils";

export default async function Finance() {
  await requireUser(["admin"]);
  const d = db();
  const fin = finance();
  const m = monthKey(today());
  const students = d.users.filter((u) => u.role === "student");
  const monthly = students.filter((u) => u.plan === "monthly").length;
  const walletTotal = students.reduce((s, u) => s + u.wallet, 0);
  const lowWallet = students.filter((u) => u.plan === "payg" && u.wallet < 100).length;
  const topups = d.txns.filter((t) => t.type === "topup" && monthKey(dateKey(new Date(t.at))) === m);
  const methods: Record<string, number> = {};
  topups.forEach((t) => (methods[t.method ?? "Other"] = (methods[t.method ?? "Other"] || 0) + (t.paid ?? 0)));
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Revenue, expenses & audit"
        title="Finance & Operations"
        subtitle="Live ledger built from every scan, top-up, rebate and expense. Export anything as CSV for the auditor."
        right={
          <div className="flex flex-wrap gap-2">
            {["transactions", "scans", "expenses", "wastage", "audit"].map((x) => (
              <a key={x} href={`/api/export?type=${x}`} className={cn(btn.ghost, btn.sm)}>
                <Download className="h-3.5 w-3.5" /> {x}.csv
              </a>
            ))}
          </div>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Subscribers"
          value={`${monthly} / ${students.length}`}
          sub={`Plan revenue ${inr(fin.subs)} this month`}
          tone="blue"
        />
        <StatCard label="Wallet float" value={inr(walletTotal)} sub="Prepaid balance held for students" tone="green" />
        <StatCard label="Top-ups this month" value={inr(fin.topups)} sub={`${topups.length} payments`} />
        <StatCard label="Low wallets" value={lowWallet} tone="red" sub="Pay-per-meal students under ₹100" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader title="Revenue mix" subtitle="Subscription vs pay-per-meal" />
          <div className="px-2 pb-4">
            <Donut
              data={[
                { name: "Monthly plans", value: fin.subs, color: "#6366f1" },
                { name: "Per-meal charges", value: fin.mealCharges, color: "#10b981" },
                { name: "Guest meals", value: fin.guests, color: "#f59e0b" },
                { name: "Rebates & refunds", value: fin.rebates + fin.disputes, color: "#f43f5e" },
              ]}
            />
          </div>
        </Card>
        <Card>
          <CardHeader title="Top-ups by method" />
          <div className="px-2 pb-4">
            <Donut
              data={Object.entries(methods).map(([k, v], i) => ({
                name: k,
                value: v,
                color: ["#fbbf24", "#06b6d4", "#a855f7", "#94a3b8"][i % 4],
              }))}
            />
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-bold">Add an expense</h3>
          <p className="mb-3 text-xs text-muted-foreground">Grocery purchases from Inventory are added automatically.</p>
          <div className="[&>div]:grid-cols-1">
            <ExpenseForm today={today()} />
          </div>
        </Card>
      </div>
      <h2 className="pt-2 text-xl font-black">Transparency board (what students see)</h2>
      <TransparencyBoard />
      <Card>
        <CardHeader
          title="Audit log"
          subtitle="Every sensitive action, who did it and when"
          right={<Badge tone="green">Append-only</Badge>}
        />
        <div className="max-h-[420px] overflow-y-auto" tabIndex={0} role="region" aria-label="Audit log">
          <table className="w-full">
            <thead className="sticky top-0 border-y bg-card">
              <tr>
                <th className="table-head">When</th>
                <th className="table-head">Actor</th>
                <th className="table-head">Action</th>
                <th className="table-head">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {d.audit.slice(0, 80).map((a) => (
                <tr key={a.id}>
                  <td className="table-cell text-xs">{prettyDateTime(a.at)}</td>
                  <td className="table-cell font-semibold">{a.actor}</td>
                  <td className="table-cell">
                    <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{a.action}</code>
                  </td>
                  <td className="table-cell text-sm text-muted-foreground">{a.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
