import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader, StatCard } from "@/components/ui";
import { ComplaintList } from "@/components/complaint-list";
import { ComplaintActions } from "@/components/admin";

export default async function Warden() {
  await requireUser(["warden"]);
  const d = db();
  const names = Object.fromEntries(d.users.map((u) => [u.id, u.name]));
  const esc = d.complaints.filter((c) => c.status === "escalated").sort((a, b) => (b.escalatedAt ?? "").localeCompare(a.escalatedAt ?? ""));
  const everEsc = d.complaints.filter((c) => c.escalatedAt);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Warden desk" title="Escalated Complaints" subtitle={`Complaints the mess team did not resolve within ${d.settings.escalationHours} hours land here automatically.`} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Waiting for you" value={esc.length} tone="red" />
        <StatCard label="Escalated (all time)" value={everEsc.length} tone="amber" />
        <StatCard label="Resolved after escalation" value={everEsc.filter((c) => c.status === "resolved").length} tone="green" />
      </div>
      <ComplaintList items={esc} names={names} escalationHours={d.settings.escalationHours} action={(c) => <ComplaintActions id={c.id} status={c.status} dispute={c.category === "billing_dispute"} refunded={!!c.refunded} />} />
    </div>
  );
}
