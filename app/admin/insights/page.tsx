import { Brain } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { crowdProfile, forecast, insights } from "@/lib/logic";
import { addDays, fmtHM, prettyDate, today } from "@/lib/time";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { SimpleBar } from "@/components/charts";
import { SLOTS } from "@/lib/types";
import { cap, cn } from "@/lib/utils";
import { db } from "@/lib/db";
import { ReportCard } from "@/components/report-card";

export default async function Insights() {
  await requireUser(["admin"]);
  const list = insights();
  const tmr = addDays(today(), 1);
  const fc = forecast(tmr);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explainable analytics"
        title="Smart Insights & Demand Prediction"
        subtitle="Forecasts and recommendations computed from scans, ratings, stock and wastage logs. Each one states the rule or model behind it, so a manager can check it."
      />
      <ReportCard report={db().reports?.[0]} />
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((i) => (
          <Card
            key={i.title}
            className={cn(
              "border-l-4 p-5",
              i.tone === "red" ? "border-l-rose-500" : i.tone === "amber" ? "border-l-amber-400" : "border-l-emerald-500",
            )}
          >
            <p className="flex items-center gap-2 font-bold">
              <Brain className="h-4 w-4 text-violet-500" /> {i.title}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{i.detail}</p>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader
          title={`Plates to cook tomorrow (${prettyDate(tmr)})`}
          subtitle="Weighted moving average + planned headcount + 5% buffer"
        />
        <div className="px-2 pb-4">
          <SimpleBar data={fc.map((f) => ({ slot: cap(f.slot), plates: f.cook, fill: "#fbbf24" }))} x="slot" y="plates" name="Plates" />
        </div>
      </Card>
      <Card>
        <CardHeader title="Peak hours (counter staffing)" />
        <div className="grid gap-4 p-5 pt-1 sm:grid-cols-2 xl:grid-cols-4">
          {SLOTS.map((s) => {
            const p = crowdProfile(s);
            return (
              <div key={s} className="rounded-xl border p-4">
                <p className="font-black">{cap(s)}</p>
                <p className="mt-1 text-sm">
                  Peak <b className="text-rose-500">{fmtHM(p.peak.from)}</b> (~{p.peak.level}/10 min)
                </p>
                <p className="text-sm">
                  Quiet <b className="text-emerald-500">{fmtHM(p.best.from)}</b>
                </p>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
