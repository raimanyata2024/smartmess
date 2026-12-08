import { Badge, Empty } from "./ui";
import type { Complaint } from "@/lib/types";
import { prettyDateTime, hoursSince } from "@/lib/time";
import type { ReactNode } from "react";

export const PRIORITY_TONE = { critical: "red", high: "amber", normal: "blue", low: "slate" } as const;
export const STATUS_TONE = { open: "blue", in_progress: "amber", resolved: "green", escalated: "red" } as const;
export const CAT_LABEL: Record<string, string> = { food_quality: "Food quality", hygiene: "Hygiene", service: "Service", billing_dispute: "Billing dispute", timing: "Timing", other: "Other" };

export function ComplaintList({ items, names, action, escalationHours }: { items: Complaint[]; names?: Record<string, string>; action?: (c: Complaint) => ReactNode; escalationHours: number }) {
  if (!items.length) return <Empty>No complaints here. 🎉</Empty>;
  return (
    <div className="space-y-4">
      {items.map((c) => {
        const age = hoursSince(c.createdAt);
        const left = Math.max(0, escalationHours - age);
        return (
          <div key={c.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-muted-foreground">#{c.code}</span>
                  <Badge tone="slate">{CAT_LABEL[c.category]}</Badge>
                  <Badge tone={STATUS_TONE[c.status]}>{c.status.replace("_", " ")}</Badge>
                  {names && c.triage && <Badge tone={PRIORITY_TONE[c.triage.priority]}>{c.triage.priority} priority</Badge>}
                  {c.refunded ? <Badge tone="green">₹{c.refunded} refunded</Badge> : null}
                </div>
                <h3 className="mt-2 font-bold">{c.title}</h3>
              </div>
              {(c.status === "open" || c.status === "in_progress") && c.triage?.safety && (
                <span className="rounded-lg bg-rose-500/15 px-2 py-1 text-[11px] font-bold text-rose-700 dark:text-rose-300">⚠ Warden alerted</span>
              )}
              {(c.status === "open" || c.status === "in_progress") && !c.triage?.safety && (
                <span className={`rounded-lg px-2 py-1 text-[11px] font-bold ${left < 12 ? "bg-rose-500/15 text-rose-500" : "bg-muted text-muted-foreground"}`}>
                  ⏱ {left > 0 ? `${Math.floor(left)}h until escalation to warden` : "escalating…"}
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{c.body}</p>
            {names && c.triage?.safety && c.status !== "resolved" && (
              <p role="alert" className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300">
                ⚠ Possible health risk. The warden was alerted when this was filed, without waiting for the {escalationHours}-hour escalation.
              </p>
            )}
            {names && c.triage && (
              <p className="mt-3 rounded-xl bg-violet-500/10 px-3 py-2 text-xs">
                <b className="text-violet-700 dark:text-violet-300">✦ {c.triage.source === "gemini" ? "Gemini triage" : "Auto-triage"}:</b> {c.triage.summary}{" "}
                <span className="text-muted-foreground">({c.triage.reason})</span>
              </p>
            )}
            {c.remarks.length > 0 && (
              <div className="mt-3 space-y-2 rounded-xl bg-muted/50 p-3">
                {c.remarks.map((r, i) => (
                  <p key={i} className="text-xs"><b>{r.by}</b> <span className="text-muted-foreground">({r.role}, {prettyDateTime(r.at)})</span>: {r.text}</p>
                ))}
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
              <span>Logged {names ? `by ${names[c.userId] ?? "student"} ` : ""}• {prettyDateTime(c.createdAt)}{c.escalatedAt ? ` • escalated ${prettyDateTime(c.escalatedAt)}` : ""}</span>
              {action?.(c)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
