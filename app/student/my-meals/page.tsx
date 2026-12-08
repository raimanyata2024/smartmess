import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { cutoffPassed, hasActivePlan, isOptedOut, studentStats } from "@/lib/logic";
import { addDays, prettyDate, fmtSlotTime, localTime, today } from "@/lib/time";
import { Badge, Card, CardHeader, PageHeader, StatCard, btn } from "@/components/ui";
import { LeaveButton, MealToggle } from "@/components/student";
import { SLOTS } from "@/lib/types";
import { cap, cn, inr } from "@/lib/utils";
import { QrCode } from "lucide-react";
/** Upcoming bookings with Eat / Skip toggles, this month's attendance and the student's scan history. */
export default async function MyMeals() {
  const u = await requireUser(["student"]);
  const d = db();
  const s = studentStats(u);
  const t = today();
  const subscribed = hasActivePlan(u);
  const upcoming = Array.from({ length: 3 }, (_, i) => addDays(t, i))
    .flatMap((date) =>
      SLOTS.map((slot) => ({
        date,
        slot,
        dish: d.dishes.find((x) => x.id === d.menu.find((m) => m.date === date && m.slot === slot)?.dishId),
      })),
    )
    .filter(
      (r) => !(r.date === t && cutoffPassed(r.date, r.slot) && d.scans.some((x) => x.userId === u.id && x.date === t && x.slot === r.slot)),
    );
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Dining history & plans"
        title="My Meals & Attendance"
        subtitle="Upcoming meal bookings, past scans and the food you've saved by cancelling early."
        right={
          <div className="flex gap-2">
            <Link href="/student/pass" className={btn.primary}>
              <QrCode className="h-4 w-4" /> Show Meal Pass
            </Link>
            <LeaveButton rebateNote={subscribed ? "Rebates are credited to your wallet." : "You won't be charged for them."} />
          </div>
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Meals attended" value={s.mealsThisMonth} sub="This month" />
        <StatCard label="Attendance" value={`${s.attendance}%`} sub="Of all meals this month" tone="green" />
        <StatCard
          label="Food waste prevented"
          value={`~${s.savedKg} kg`}
          sub={`${s.optOutCount} meals cancelled early${s.rebateTotal ? ` • ${inr(s.rebateTotal)} rebated` : ""}`}
          tone="violet"
        />
      </div>
      <Card>
        <CardHeader title="Upcoming meals (next 3 days)" subtitle="Change your plan until each cutoff" />
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-y bg-muted/40">
              <tr>
                <th className="table-head">Date</th>
                <th className="table-head">Meal</th>
                <th className="table-head">Dish</th>
                <th className="table-head">Time</th>
                <th className="table-head">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {upcoming.map((r) => {
                const c = d.settings.slots[r.slot];
                return (
                  <tr key={r.date + r.slot}>
                    <td className="table-cell font-semibold">{prettyDate(r.date)}</td>
                    <td className="table-cell">
                      <Badge tone="amber">{r.slot}</Badge>
                    </td>
                    <td className="table-cell">
                      {r.dish?.emoji} {r.dish?.name}
                    </td>
                    <td className="table-cell text-xs text-muted-foreground">
                      {fmtSlotTime(c.start)} – {fmtSlotTime(c.end)}
                    </td>
                    <td className="table-cell">
                      <MealToggle
                        compact
                        date={r.date}
                        slot={r.slot}
                        eating={!isOptedOut(u.id, r.date, r.slot)}
                        locked={cutoffPassed(r.date, r.slot)}
                        rebate={subscribed ? d.settings.skipRebate[r.slot] : 0}
                        cutoffLabel={fmtSlotTime(c.cutoff)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <ScanHistory userId={u.id} />
    </div>
  );
}

/** The student's 25 most recent scans at the gate. */
function ScanHistory({ userId }: { userId: string }) {
  const history = db()
    .scans.filter((x) => x.userId === userId)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 25);
  return (
    <Card>
      <CardHeader title="Scan history" subtitle="Every time your pass was scanned" />
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="border-y bg-muted/40">
            <tr>
              <th className="table-head">Date</th>
              <th className="table-head">Meal</th>
              <th className="table-head">Scanned at</th>
              <th className="table-head">Gate</th>
              <th className="table-head">Charged</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {history.map((h) => (
              <tr key={h.id}>
                <td className="table-cell font-semibold">{prettyDate(h.date)}</td>
                <td className="table-cell">{cap(h.slot)}</td>
                <td className="table-cell">{localTime(h.at)}</td>
                <td className="table-cell text-muted-foreground">{h.gate}</td>
                <td className={cn("table-cell font-bold", h.charge ? "text-rose-500" : "text-emerald-500")}>
                  {h.charge ? `−₹${h.charge}` : "Plan"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
