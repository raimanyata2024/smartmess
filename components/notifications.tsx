"use client";
import { useEffect } from "react";
import { markNotificationsReadAction } from "@/app/actions";

/** Marks all notifications as read. */
export function MarkRead({ unread }: { unread: number }) {
  useEffect(() => {
    if (unread > 0) {
      const t = setTimeout(() => markNotificationsReadAction(), 1500);
      return () => clearTimeout(t);
    }
  }, [unread]);
  return null;
}
