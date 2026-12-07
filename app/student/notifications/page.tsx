import { requireUser } from "@/lib/auth";
import { NotificationsPage } from "@/components/notifications-page";

export default async function Page() {
  const u = await requireUser(["student"]);
  return <NotificationsPage user={u} />;
}
