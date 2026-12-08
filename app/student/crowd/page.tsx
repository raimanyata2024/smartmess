import { requireUser } from "@/lib/auth";
import { crowdLevel, crowdProfile, currentOrNextSlot } from "@/lib/logic";
import { fmtHM, DAY_NAMES, weekday, today } from "@/lib/time";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { SimpleBar } from "@/components/charts";
import { SLOTS } from "@/lib/types";
import { cap } from "@/lib/utils";

const COLORS = { green: "#10b981", amber: "#fbbf24", red: "#f43f5e" };

export default async function CrowdPage() {
  await requireUser(["student"]);
  const next = currentOrNextSlot();
  const profiles = SLOTS.map((s) => crowdProfile(s));
  const dayName = DAY_NAMES[weekday(today())];
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Skip the queue"
        title="Best Time to Go"
        subtitle={`How crowded the mess usually is on ${dayName}s, from the last 4 weeks of QR scans. Go in a green slot and you'll walk straight in.`}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {profiles.map((p) => {
          const lvl = crowdLevel(p.live, p.max);
          return (
            <Card key={p.slot} className={p.slot === next.slot ? "p-5 ring-2 ring-amber-400" : "p-5"}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-black">{cap(p.slot)}</p>
                {p.slot === next.slot && <Badge tone="amber">{next.serving ? "Serving now" : "Next"}</Badge>}
              </div>
              <p className="mt-3 text-[11px] font-bold uppercase text-muted-foreground">Best time</p>
              <p className="text-2xl font-black text-emerald-500">
                {fmtHM(p.best.from)} – {fmtHM(p.best.to)}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Avoid {fmtHM(p.peak.from)} – {fmtHM(p.peak.to)} (~{p.peak.level} people / 10 min)
              </p>
              {p.slot === next.slot && next.serving && (
                <p className="mt-2 text-xs font-bold">
                  Right now: <Badge tone={lvl.tone}>{lvl.label}</Badge> {p.live} entries in last 10 min
                </p>
              )}
            </Card>
          );
        })}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {profiles.map((p) => (
          <Card key={p.slot}>
            <CardHeader
              title={`${cap(p.slot)} crowd on ${dayName}s`}
              subtitle="Average students entering per 10 minutes"
              right={
                <div className="flex gap-1.5">
                  <Badge tone="green">Quiet</Badge>
                  <Badge tone="amber">Moderate</Badge>
                  <Badge tone="red">Busy</Badge>
                </div>
              }
            />
            <div className="px-3 pb-4">
              <SimpleBar
                data={p.buckets.map((b) => ({ time: b.label, people: b.sameDay, fill: COLORS[crowdLevel(b.sameDay, p.max).tone] }))}
                x="time"
                y="people"
                name="People / 10 min"
                height={220}
              />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
