import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader, StatCard } from "@/components/ui";
import { ComplaintList } from "@/components/complaint-list";
import { ComplaintActions } from "@/components/admin";
import { cn } from "@/lib/utils";
import { PRIORITY_RANK } from "@/lib/logic";

export default async function AdminComplaints({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  await requireUser(["admin"]);
  const f = (await searchParams).f ?? "active";
  const d = db();
  const names = Object.fromEntries(d.users.map((u) => [u.id, u.name]));
  const all = [...d.complaints].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const active = (c: (typeof all)[number]) => c.status === "open" || c.status === "in_progress";
  const urgent = (c: (typeof all)[number]) =>
    (active(c) || c.status === "escalated") && (c.triage?.priority === "critical" || c.triage?.priority === "high");
  const filtered = all
    .filter((c) =>
      f === "active"
        ? active(c)
        : f === "urgent"
          ? urgent(c)
          : f === "disputes"
            ? c.category === "billing_dispute"
            : f === "all"
              ? true
              : c.status === f,
    )
    // open work is ordered by triage priority, then newest first
    .sort((a, b) =>
      f === "active" || f === "urgent" ? PRIORITY_RANK[a.triage?.priority ?? "normal"] - PRIORITY_RANK[b.triage?.priority ?? "normal"] : 0,
    );
  const resolved = all.filter((c) => c.resolvedAt);
  const avgHrs = resolved.length
    ? Math.round(
        resolved.reduce((s, c) => s + (Date.parse(c.resolvedAt ?? c.createdAt) - Date.parse(c.createdAt)) / 3.6e6, 0) / resolved.length,
      )
    : 0;
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Accountability"
        title="Complaints & Billing Disputes"
        subtitle={`Every complaint is triaged on arrival (priority, one-line summary, draft reply). Possible health risks reach the warden at once; everything else escalates after ${d.settings.escalationHours} hours.`}
      />
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Active" value={all.filter((c) => c.status === "open" || c.status === "in_progress").length} />
        <StatCard label="Escalated" value={all.filter((c) => c.status === "escalated").length} tone="red" />
        <StatCard label="Disputes" value={all.filter((c) => c.category === "billing_dispute").length} tone="blue" />
        <StatCard label="Avg resolution" value={`${avgHrs} h`} tone="green" />
      </div>
      <div className="flex flex-wrap gap-2">
        {["active", "urgent", "escalated", "disputes", "resolved", "all"].map((x) => (
          <Link
            key={x}
            href={`?f=${x}`}
            aria-current={f === x ? "page" : undefined}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-bold capitalize",
              f === x && "border-amber-400 bg-amber-400 text-slate-950",
            )}
          >
            {x}
          </Link>
        ))}
      </div>
      <ComplaintList
        items={filtered}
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
