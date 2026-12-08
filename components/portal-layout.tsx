/** Shared server layout for the three portals: checks the role, runs due automations and frames the page in the shell. */
import type { ReactNode } from "react";
import { Shell } from "@/components/shell";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { notificationsFor, runAutomations } from "@/lib/logic";
import type { Role } from "@/lib/types";

const SUBTITLE: Record<Role, (u: Awaited<ReturnType<typeof requireUser>>) => string> = {
  student: (u) => `${u.rollNo} • ${u.hostel ?? ""}`,
  admin: () => "Mess Manager",
  warden: () => "Hostel Warden",
};

/** Wraps a portal page: signs-in check for the role, due automations, unread count and the shell. */
export async function PortalLayout({ role, children }: { role: Role; children: ReactNode }) {
  const u = await requireUser([role]);
  runAutomations();
  const unread = notificationsFor(u).filter((n) => !n.readBy.includes(u.id)).length;
  return (
    <Shell role={role} user={{ name: u.name, sub: SUBTITLE[role](u) }} unread={unread} messName={db().settings.messName}>
      {children}
    </Shell>
  );
}

/** Skeleton shown while a portal page loads on the server. */
export function PortalLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">Loading…</span>
      <div className="h-10 w-64 animate-pulse rounded-xl bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl bg-muted" />
    </div>
  );
}
