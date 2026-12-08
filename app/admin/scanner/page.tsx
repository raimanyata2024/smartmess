import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { slotAt } from "@/lib/logic";
import { localTime, today } from "@/lib/time";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { Scanner } from "@/components/scanner";
import { SLOTS } from "@/lib/types";
import { cap } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ScannerPage() {
  await requireUser(["admin"]);
  const d = db();
  const t = today();
  const todays = d.scans.filter((s) => s.date === t).sort((a, b) => b.at.localeCompare(a.at));
  const dupes = d.audit.filter((a) => a.action === "scan.duplicate").slice(0, 5);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Meal authentication"
        title="QR Pass Scanner"
        subtitle="Verifies the rotating, signed pass in under a second: expired screenshots, tampered codes, duplicate entries, cancelled meals and empty wallets are all rejected."
      />
      <Scanner slots={SLOTS} defaultSlot={slotAt()} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={`Today's entries (${todays.length})`} />
          <div className="max-h-[420px] overflow-y-auto" tabIndex={0} role="region" aria-label="Recent scans">
            <table className="w-full">
              <thead className="sticky top-0 border-y bg-card">
                <tr>
                  <th className="table-head">Student</th>
                  <th className="table-head">Meal</th>
                  <th className="table-head">Time</th>
                  <th className="table-head">Gate</th>
                  <th className="table-head">Charge</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {todays.map((s) => (
                  <tr key={s.id}>
                    <td className="table-cell font-semibold">{d.users.find((u) => u.id === s.userId)?.name}</td>
                    <td className="table-cell">{cap(s.slot)}</td>
                    <td className="table-cell">{localTime(s.at)}</td>
                    <td className="table-cell">{s.gate}</td>
                    <td className="table-cell">{s.charge ? `₹${s.charge}` : <Badge tone="blue">Plan</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card>
          <CardHeader title="Blocked attempts" subtitle="Duplicate entries (fraud log)" />
          <ul className="space-y-2 px-5 pb-5 text-sm">
            {dupes.length ? (
              dupes.map((a) => (
                <li key={a.id} className="rounded-xl bg-rose-500/10 p-2.5 text-xs">
                  <b>{a.detail}</b>
                  <br />
                  <span className="text-muted-foreground">
                    {localTime(a.at)} • {a.actor}
                  </span>
                </li>
              ))
            ) : (
              <li className="text-xs text-muted-foreground">None today.</li>
            )}
          </ul>
        </Card>
      </div>
    </div>
  );
}
