import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { ComplaintList } from "@/components/complaint-list";
import { ComplaintActions } from "@/components/admin";

export default async function All() {
  await requireUser(["warden"]);
  const d = db();
  const names = Object.fromEntries(d.users.map((u) => [u.id, u.name]));
  const all = [...d.complaints].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Oversight" title="All Complaints" subtitle="Full history across students, including billing disputes." />
      <ComplaintList
        items={all}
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
    </div>
  );
}
