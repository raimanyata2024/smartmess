import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { BroadcastForm, ResetButton, SettingsForm } from "@/components/admin";
import { SLOTS } from "@/lib/types";
import { cap } from "@/lib/utils";

export default async function Settings() {
  await requireUser(["admin"]);
  const s = db().settings;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Configuration" title="Mess Settings" />
      <Card className="p-5">
        <SettingsForm>
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="f-messName">
                Mess name
              </label>
              <input id="f-messName" name="messName" defaultValue={s.messName} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="f-monthlyPlanPrice">
                Monthly plan price (₹)
              </label>
              <input id="f-monthlyPlanPrice" name="monthlyPlanPrice" type="number" defaultValue={s.monthlyPlanPrice} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="f-escalationHours">
                Escalate complaints after (h)
              </label>
              <input id="f-escalationHours" name="escalationHours" type="number" defaultValue={s.escalationHours} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="f-qrWindowSeconds">
                QR rotates every (s)
              </label>
              <input id="f-qrWindowSeconds" name="qrWindowSeconds" type="number" defaultValue={s.qrWindowSeconds} className="input" />
            </div>
          </div>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full">
              <thead className="border-y bg-muted/40">
                <tr>
                  <th className="table-head">Meal</th>
                  <th className="table-head">Opens</th>
                  <th className="table-head">Closes</th>
                  <th className="table-head">Cutoff</th>
                  <th className="table-head">Price ₹</th>
                  <th className="table-head">Cancel rebate ₹</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {SLOTS.map((x) => (
                  <tr key={x}>
                    <td className="table-cell font-bold">{cap(x)}</td>
                    <td className="table-cell">
                      <input
                        type="time"
                        name={`start_${x}`}
                        aria-label={`${x} start time`}
                        defaultValue={s.slots[x].start}
                        className="input"
                      />
                    </td>
                    <td className="table-cell">
                      <input type="time" name={`end_${x}`} aria-label={`${x} end time`} defaultValue={s.slots[x].end} className="input" />
                    </td>
                    <td className="table-cell">
                      <input
                        type="time"
                        name={`cutoff_${x}`}
                        aria-label={`${x} cancel cutoff`}
                        defaultValue={s.slots[x].cutoff}
                        className="input"
                      />
                    </td>
                    <td className="table-cell">
                      <input type="number" name={`price_${x}`} aria-label={`${x} price`} defaultValue={s.mealPrices[x]} className="input" />
                    </td>
                    <td className="table-cell">
                      <input
                        type="number"
                        name={`rebate_${x}`}
                        aria-label={`${x} rebate`}
                        defaultValue={s.skipRebate[x]}
                        className="input"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SettingsForm>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Announcement to all students" />
          <div className="px-5 pb-5">
            <BroadcastForm />
          </div>
        </Card>
        <Card>
          <CardHeader title="Demo data" subtitle="Restore the seeded 35-day history" />
          <div className="px-5 pb-5">
            <ResetButton />
          </div>
        </Card>
      </div>
    </div>
  );
}
