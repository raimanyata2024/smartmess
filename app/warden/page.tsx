import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader, StatCard } from "@/components/ui";
import { ComplaintList } from "@/components/complaint-list";
import { ComplaintActions } from "@/components/admin";
import { ReportCard } from "@/components/report-card";

export default async function Warden() {
  await requireUser(["warden"]);
  const d = db();
  const names = Object.fromEntries(d.users.map((u) => [u.id, u.name]));
  // escalated tickets plus open food-safety alerts, which reach the warden immediately
  const safety = (c: (typeof d.complaints)[number]) => !!c.triage?.safety && (c.status === "open" || c.status === "in_progress");
  const esc = d.complaints
    .filter((c) => c.status === "escalated" || safety(c))
    .sort((a, b) => Number(safety(b)) - Number(safety(a)) || (b.escalatedAt ?? b.createdAt).localeCompare(a.escalatedAt ?? a.createdAt));
  const everEsc = d.complaints.filter((c) => c.escalatedAt);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Warden desk"
        title="Escalations & Safety Alerts"
        subtitle={`Possible health risks arrive here the moment they are reported; other complaints arrive if the mess team hasn't resolved them within ${d.settings.escalationHours} hours.`}
      />
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Waiting for you" value={esc.length} tone="red" />
        <StatCard label="Open safety alerts" value={d.complaints.filter(safety).length} tone="red" />
        <StatCard label="Escalated (all time)" value={everEsc.length} tone="amber" />
        <StatCard label="Resolved after escalation" value={everEsc.filter((c) => c.status === "resolved").length} tone="green" />
      </div>
      <ComplaintList
        items={esc}
        names={names}
        escalationHours={d.settings.escalationHours}
        action={(c) => (
          <ComplaintActions
            id={c.id}
            status={c.status}
            dispute={c.category === "billing_dispute"}
            refunded={!!c.refunded}
            suggestedReply={c.triage?.suggestedReply}
          />
        )}
      />
      <ReportCard report={d.reports?.[0]} />
    </div>
  );
}
