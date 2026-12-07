import { requireUser } from "@/lib/auth";
import { NotificationsPage } from "@/components/notifications-page";

export default async function Page() {
  const u = await requireUser(["admin"]);
  return <NotificationsPage user={u} />;
}
