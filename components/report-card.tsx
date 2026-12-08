import { Card, CardHeader } from "./ui";
import { GenerateReportButton } from "./admin";
import { aiEnabled } from "@/lib/ai";
import { prettyDate, prettyDateTime } from "@/lib/time";
import type { MessReport } from "@/lib/types";

const Section = ({ title, items, tone }: { title: string; items: string[]; tone: string }) =>
  items.length ? (
    <div>
      <h4 className={`text-xs font-black uppercase tracking-wide ${tone}`}>{title}</h4>
      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm">
        {items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    </div>
  ) : null;

/** The latest weekly mess report, with a button to write a fresh one. */
export function ReportCard({ report }: { report?: MessReport }) {
  return (
    <Card>
      <CardHeader
        title="Weekly mess report"
        subtitle={
          report
            ? `Week ending ${prettyDate(report.weekEnding)} · ${report.source === "gemini" ? "written by Gemini from the data below" : "generated from the data below"} · ${prettyDateTime(report.generatedAt)} by ${report.generatedBy}`
            : "A one-page brief for the mess committee: what went well, what didn't, and what to change next week."
        }
        right={<GenerateReportButton ai={aiEnabled()} />}
      />
      {report ? (
        <div className="space-y-4 px-5 pb-5">
          <p className="font-bold">{report.headline}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {Object.entries(report.facts).map(([k, v]) => (
              <div key={k} className="rounded-xl border p-2.5">
                <p className="text-[10px] font-bold uppercase text-muted-foreground">{k}</p>
                <p className="font-black">{v}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <Section title="What went well" items={report.wins} tone="text-emerald-700 dark:text-emerald-400" />
            <Section title="Concerns" items={report.concerns} tone="text-rose-700 dark:text-rose-400" />
            <Section title="Actions for next week" items={report.actions} tone="text-amber-700 dark:text-amber-400" />
          </div>
          {report.studentVoice && (
            <p className="rounded-xl bg-muted/60 p-3 text-sm">
              <b>What students are saying:</b> {report.studentVoice}
            </p>
          )}
        </div>
      ) : (
        <p className="px-5 pb-5 text-sm text-muted-foreground">
          No report yet. Generate one to summarise this week&apos;s meals, ratings, waste, complaints and money.
        </p>
      )}
    </Card>
  );
}
