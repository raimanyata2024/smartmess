import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader, StatCard } from "@/components/ui";
import { NewComplaintButton } from "@/components/student";
import { ComplaintList } from "@/components/complaint-list";

export default async function Complaints() {
  const u = await requireUser(["student"]);
  const d = db();
  const mine = d.complaints.filter((c) => c.userId === u.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Issue tracker & grievances"
        title="Mess Complaints"
        subtitle="Report food, hygiene, service or billing issues. Anything not solved within 48 hours goes to the hostel warden automatically."
        right={<NewComplaintButton />}
      />
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Active" value={mine.filter((c) => c.status === "open" || c.status === "in_progress").length} sub="Under review" />
        <StatCard label="Escalated" value={mine.filter((c) => c.status === "escalated").length} tone="red" sub="With the warden" />
        <StatCard label="Resolved" value={mine.filter((c) => c.status === "resolved").length} tone="green" sub="Action completed" />
        <StatCard label="SLA" value={`${d.settings.escalationHours}h`} tone="violet" sub="Before auto-escalation" />
      </div>
      <ComplaintList items={mine} escalationHours={d.settings.escalationHours} />
    </div>
  );
}
