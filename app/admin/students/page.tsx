import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { hasActivePlan } from "@/lib/logic";
import { monthKey, today } from "@/lib/time";
import { Badge, Card, PageHeader } from "@/components/ui";
import { inr } from "@/lib/utils";

export default async function Students() {
  await requireUser(["admin"]);
  const d = db();
  const m = monthKey(today());
  const rows = d.users
    .filter((u) => u.role === "student")
    .map((u) => ({
      u,
      meals: d.scans.filter((s) => s.userId === u.id && monthKey(s.date) === m).length,
      skips: d.optOuts.filter((o) => o.userId === u.id && monthKey(o.date) === m).length,
    }));
  return (
    <div>
      <PageHeader
        eyebrow="Digital identities"
        title={`Students (${rows.length})`}
        subtitle="Each student has one account and one rotating QR pass."
      />
      <Card className="overflow-x-auto">
        <table className="w-full">
          <thead className="border-b bg-muted/40">
            <tr>
              <th className="table-head">Student</th>
              <th className="table-head">Roll no.</th>
              <th className="table-head">Hostel</th>
              <th className="table-head">Plan</th>
              <th className="table-head">Wallet</th>
              <th className="table-head">Meals (month)</th>
              <th className="table-head">Cancelled</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map(({ u, meals, skips }) => (
              <tr key={u.id}>
                <td className="table-cell">
                  <p className="font-semibold">{u.name}</p>
                  <p className="text-[11px] text-muted-foreground">{u.email}</p>
                </td>
                <td className="table-cell font-mono text-xs">{u.rollNo}</td>
                <td className="table-cell">
                  {u.hostel} • {u.room}
                </td>
                <td className="table-cell">
                  <Badge tone={hasActivePlan(u) ? "blue" : "amber"}>{hasActivePlan(u) ? "Monthly" : "Per meal"}</Badge>
                </td>
                <td className={`table-cell font-bold ${u.plan === "payg" && u.wallet < 100 ? "text-rose-500" : ""}`}>{inr(u.wallet)}</td>
                <td className="table-cell">{meals}</td>
                <td className="table-cell">{skips}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
