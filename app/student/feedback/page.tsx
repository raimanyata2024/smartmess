import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { prettyDate } from "@/lib/time";
import { Card, CardHeader, PageHeader, StatCard, Empty } from "@/components/ui";
import { RateMealButton } from "@/components/student";
import { Stars } from "@/components/client-ui";
import { cap, must } from "@/lib/utils";

export default async function Feedback() {
  const u = await requireUser(["student"]);
  const d = db();
  const eaten = d.scans
    .filter((s) => s.userId === u.id)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 14);
  const mine = d.ratings.filter((r) => r.userId === u.id).sort((a, b) => b.at.localeCompare(a.at));
  const avg = mine.length ? (mine.reduce((s, r) => s + r.stars, 0) / mine.length).toFixed(1) : "—";
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Dining feedback & reviews"
        title="Meal Ratings & Feedback"
        subtitle="Rate meals you actually ate (verified by your pass scan). Low-rated dishes are flagged to the kitchen automatically."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Your average" value={`${avg} / 5`} />
        <StatCard label="Reviews" value={mine.length} sub="Logged by you" tone="violet" />
        <StatCard label="Verified" value="100%" sub="Only scanned meals can be rated" tone="green" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Recent meals you ate" subtitle="Click 'Rate Meal' to submit feedback" />
          <ul className="divide-y">
            {eaten.map((s) => {
              const dish = must(
                d.dishes.find((x) => x.id === d.menu.find((m) => m.date === s.date && m.slot === s.slot)?.dishId),
                "dish",
              );
              const r = d.ratings.find((x) => x.userId === u.id && x.date === s.date && x.slot === s.slot);
              return (
                <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div>
                    <p className="text-sm font-bold">
                      {cap(s.slot)} <span className="font-normal text-muted-foreground">• {prettyDate(s.date)}</span>
                    </p>
                    <p className="text-sm">
                      {dish.emoji} {dish.name}
                    </p>
                  </div>
                  {r ? (
                    <div className="text-right">
                      <Stars value={r.stars} />
                      <p className="text-[10px] text-muted-foreground">Your rating</p>
                    </div>
                  ) : (
                    <RateMealButton date={s.date} slot={s.slot} dish={dish.name} />
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Your previous reviews" />
          <div className="space-y-3 px-5 pb-5">
            {mine.length ? (
              mine.slice(0, 10).map((r) => (
                <div key={r.id} className="rounded-xl border p-3">
                  <div className="flex items-center justify-between">
                    <Stars value={r.stars} size={14} />
                    <span className="text-[10px] text-muted-foreground">{prettyDate(r.date)}</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold">{d.dishes.find((x) => x.id === r.dishId)?.name}</p>
                  {r.comment && <p className="mt-1 text-xs italic text-muted-foreground">“{r.comment}”</p>}
                </div>
              ))
            ) : (
              <Empty>No reviews yet.</Empty>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
