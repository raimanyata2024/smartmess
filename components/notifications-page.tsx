import { Bell, Utensils, Wallet, AlertCircle, Info } from "lucide-react";
import type { User } from "@/lib/types";
import { notificationsFor } from "@/lib/logic";
import { prettyDateTime } from "@/lib/time";
import { PageHeader, Empty } from "./ui";
import { MarkRead } from "./notifications";
import { cn } from "@/lib/utils";

const ICON = { menu: Utensils, wallet: Wallet, complaint: AlertCircle, system: Info, meal: Bell };

/** Notification inbox shared by all three portals. */
export function NotificationsPage({ user }: { user: User }) {
  const list = notificationsFor(user);
  const unread = list.filter((n) => !n.readBy.includes(user.id)).length;
  return (
    <div>
      <PageHeader eyebrow="Inbox" title="Notifications" subtitle={`${unread} unread • menu changes, wallet activity, complaint updates`} />
      <MarkRead unread={unread} />
      {list.length ? (
        <div className="space-y-3">
          {list.map((n) => {
            const Icon = ICON[n.kind];
            const isNew = !n.readBy.includes(user.id);
            return (
              <div key={n.id} className={cn("card flex gap-4 p-4", isNew && "border-amber-400/50 bg-amber-400/5")}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-muted">
                  <Icon className="h-4 w-4 text-amber-500" />
                </span>
                <div className="flex-1">
                  <p className="text-sm font-bold">
                    {n.title} {isNew && <span className="ml-1 rounded bg-amber-400 px-1.5 text-[10px] font-black text-slate-950">NEW</span>}
                  </p>
                  <p className="text-sm text-muted-foreground">{n.body}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{prettyDateTime(n.at)}</p>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Empty>No notifications yet.</Empty>
      )}
    </div>
  );
}
