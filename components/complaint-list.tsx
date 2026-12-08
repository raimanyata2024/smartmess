import { Badge, Empty } from "./ui";
import type { Complaint, TriageTrail } from "@/lib/types";
import { prettyDateTime, hoursSince } from "@/lib/time";
import type { ReactNode } from "react";

/** Badge colour for each complaint priority. */
export const PRIORITY_TONE = { critical: "red", high: "amber", normal: "blue", low: "slate" } as const;
/** Badge colour for each complaint status. */
export const STATUS_TONE = { open: "blue", in_progress: "amber", resolved: "green", escalated: "red" } as const;
/** Human-readable label for each complaint category. */
export const CAT_LABEL: Record<string, string> = {
  food_quality: "Food quality",
  hygiene: "Hygiene",
  service: "Service",
  billing_dispute: "Billing dispute",
  timing: "Timing",
  other: "Other",
};

type Props = { names?: Record<string, string>; action?: (c: Complaint) => ReactNode; escalationHours: number };

/** List of complaints with status, priority, SLA timer, triage trail and staff actions. */
export function ComplaintList({ items, ...rest }: Props & { items: Complaint[] }) {
  if (!items.length) return <Empty>No complaints here. 🎉</Empty>;
  return (
    <div className="space-y-4">
      {items.map((c) => (
        <ComplaintCard key={c.id} c={c} {...rest} />
      ))}
    </div>
  );
}

function ComplaintCard({ c, names, action, escalationHours }: Props & { c: Complaint }) {
  const active = c.status === "open" || c.status === "in_progress";
  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-muted-foreground">#{c.code}</span>
            <Badge tone="slate">{CAT_LABEL[c.category]}</Badge>
            <Badge tone={STATUS_TONE[c.status]}>{c.status.replace("_", " ")}</Badge>
            {names && c.triage && <Badge tone={PRIORITY_TONE[c.triage.priority]}>{c.triage.priority} priority</Badge>}
            {c.refunded ? <Badge tone="green">₹{c.refunded} refunded</Badge> : null}
          </div>
          <h2 className="mt-2 font-bold">{c.title}</h2>
        </div>
        {active && <EscalationTag c={c} escalationHours={escalationHours} />}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{c.body}</p>
      {names && <StaffTriage c={c} escalationHours={escalationHours} />}
      {c.remarks.length > 0 && (
        <div className="mt-3 space-y-2 rounded-xl bg-muted/50 p-3">
          {c.remarks.map((r, i) => (
            <p key={i} className="text-xs">
              <b>{r.by}</b>{" "}
              <span className="text-muted-foreground">
                ({r.role}, {prettyDateTime(r.at)})
              </span>
              : {r.text}
            </p>
          ))}
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>
          Logged {names ? `by ${names[c.userId] ?? "student"} ` : ""}• {prettyDateTime(c.createdAt)}
          {c.escalatedAt ? ` • escalated ${prettyDateTime(c.escalatedAt)}` : ""}
        </span>
        {action?.(c)}
      </div>
    </div>
  );
}

/** Safety complaints go to the warden at once; everything else shows the time left before auto-escalation. */
function EscalationTag({ c, escalationHours }: { c: Complaint; escalationHours: number }) {
  if (c.triage?.safety)
    return (
      <span className="rounded-lg bg-rose-500/15 px-2 py-1 text-[11px] font-bold text-rose-700 dark:text-rose-300">⚠ Warden alerted</span>
    );
  const left = Math.max(0, escalationHours - hoursSince(c.createdAt));
  return (
    <span
      className={`rounded-lg px-2 py-1 text-[11px] font-bold ${left < 12 ? "bg-rose-500/15 text-rose-700 dark:text-rose-300" : "bg-muted text-muted-foreground"}`}
    >
      ⏱ {left > 0 ? `${Math.floor(left)}h until escalation to warden` : "escalating…"}
    </span>
  );
}

/** Staff-only: safety banner, AI summary and how the priority was decided. */
function StaffTriage({ c, escalationHours }: { c: Complaint; escalationHours: number }) {
  const t = c.triage;
  if (!t) return null;
  return (
    <>
      {t.safety && c.status !== "resolved" && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300"
        >
          ⚠ Possible health risk. The warden was alerted when this was filed, without waiting for the {escalationHours}-hour escalation.
        </p>
      )}
      <p className="mt-3 rounded-xl bg-violet-500/10 px-3 py-2 text-xs">
        <b className="text-violet-700 dark:text-violet-300">✦ {t.source === "gemini" ? "Gemini triage" : "Auto-triage"}:</b> {t.summary}{" "}
        <span className="text-muted-foreground">({t.reason})</span>
        {t.trail && <TriageTrailLine trail={t.trail} final={t.priority} />}
      </p>
    </>
  );
}

/** "How was this decided": the keyword check and Gemini's proposal side by side, and which one won. */
function TriageTrailLine({ trail, final }: { trail: TriageTrail; final: string }) {
  return (
    <span className="mt-1.5 block text-[11px] text-muted-foreground">
      <b>How this was decided:</b> keyword safety check → <b>{trail.rules}</b> ({trail.rulesReason}) · Gemini →{" "}
      {trail.ai ? <b>{trail.ai}</b> : <i>unavailable, keyword result used</i>} · final <b>{final}</b>
      {trail.overridden && (
        <span className="font-bold text-rose-600 dark:text-rose-300">
          {" "}
          (safety rule overrode Gemini: a possible health risk is never downgraded)
        </span>
      )}
    </span>
  );
}
