import { Shell } from "@/components/shell";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { notificationsFor, runAutomations } from "@/lib/logic";

export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const u = await requireUser(["student"]);
  runAutomations();
  const unread = notificationsFor(u).filter((n) => !n.readBy.includes(u.id)).length;
  const sub = u.role === "student" ? `${u.rollNo} • ${u.hostel ?? ""}` : u.role === "admin" ? "Mess Manager" : "Hostel Warden";
  return (
    <Shell role="student" user={{ name: u.name, sub }} unread={unread} messName={db().settings.messName}>
      {children}
    </Shell>
  );
}
