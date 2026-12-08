"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  LayoutDashboard,
  Calendar,
  UtensilsCrossed,
  Star,
  AlertCircle,
  CreditCard,
  Bell,
  User,
  Settings,
  Headphones,
  Menu,
  X,
  LogOut,
  QrCode,
  Users2,
  ScanLine,
  Trash2,
  Package,
  LineChart,
  Brain,
  Landmark,
  ShieldAlert,
  Clock3,
  ChefHat,
  UserPlus,
} from "lucide-react";
import { cn, must } from "@/lib/utils";
import { Logo } from "./logo";
import { ThemeToggle } from "./client-ui";
import { logoutAction } from "@/app/actions";
import type { Role } from "@/lib/types";
import { PageSearch } from "./page-search";
import { MobileMenu } from "./mobile-menu";

type Item = { href: string; label: string; icon: typeof LayoutDashboard; badge?: boolean };

const NAV: Record<string, Item[]> = {
  student: [
    { href: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/student/pass", label: "Meal Pass (QR)", icon: QrCode },
    { href: "/student/menu", label: "Weekly Menu", icon: Calendar },
    { href: "/student/my-meals", label: "My Meals", icon: UtensilsCrossed },
    { href: "/student/guests", label: "Guest Meals", icon: UserPlus },
    { href: "/student/crowd", label: "Best Time to Go", icon: Clock3 },
    { href: "/student/payments", label: "Payments & Plan", icon: CreditCard },
    { href: "/student/feedback", label: "Feedback", icon: Star },
    { href: "/student/complaints", label: "Complaints", icon: AlertCircle },
    { href: "/student/transparency", label: "Mess Accounts", icon: Landmark },
    { href: "/student/notifications", label: "Notifications", icon: Bell, badge: true },
    { href: "/student/profile", label: "Profile & Settings", icon: User },
  ],
  admin: [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/scanner", label: "QR Scanner", icon: ScanLine },
    { href: "/admin/menus", label: "Menu Management", icon: ChefHat },
    { href: "/admin/attendance", label: "Headcount & Forecast", icon: Users2 },
    { href: "/admin/food-records", label: "Wastage & Food Records", icon: Trash2 },
    { href: "/admin/inventory", label: "Inventory", icon: Package },
    { href: "/admin/complaints", label: "Complaints & Disputes", icon: AlertCircle },
    { href: "/admin/ratings", label: "Ratings & Feedback", icon: Star },
    { href: "/admin/finance", label: "Finance & Audit", icon: LineChart },
    { href: "/admin/insights", label: "Smart Insights", icon: Brain },
    { href: "/admin/students", label: "Students", icon: User },
    { href: "/admin/notifications", label: "Notifications", icon: Bell, badge: true },
    { href: "/admin/settings", label: "Mess Settings", icon: Settings },
  ],
  warden: [
    { href: "/warden", label: "Escalations", icon: ShieldAlert },
    { href: "/warden/complaints", label: "All Complaints", icon: AlertCircle },
    { href: "/warden/accounts", label: "Mess Accounts", icon: Landmark },
    { href: "/warden/notifications", label: "Notifications", icon: Bell, badge: true },
  ],
};

/** Portal frame: sidebar navigation, top bar with search, notifications and theme toggle. */
export function Shell({
  role,
  user,
  unread,
  messName,
  children,
}: {
  role: Role;
  user: { name: string; sub: string };
  unread: number;
  messName: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const items = NAV[role];
  const roleLabel = role === "student" ? "STUDENT" : role === "admin" ? "ADMIN" : "WARDEN";
  const notifHref = must(
    items.find((i) => i.badge),
    "notification link",
  ).href;

  const sidebar = (
    <Sidebar
      items={items}
      roleLabel={roleLabel}
      pathname={pathname}
      unread={unread}
      messName={messName}
      onNavigate={() => setOpen(false)}
    />
  );

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-amber-400 focus:px-4 focus:py-2 focus:font-bold focus:text-slate-950"
      >
        Skip to content
      </a>
      <aside className="sticky top-0 hidden h-dvh w-[264px] shrink-0 lg:block">{sidebar}</aside>
      {open && <MobileMenu onClose={() => setOpen(false)}>{sidebar}</MobileMenu>}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur sm:px-6">
          <button
            className="grid h-10 w-10 place-items-center rounded-xl border lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <PageSearch items={items} />
          <div className="ml-auto flex items-center gap-2">
            {role === "student" && (
              <Link
                href="/student/pass"
                className="hidden items-center gap-2 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-600 sm:inline-flex"
              >
                <QrCode className="h-4 w-4" /> Show Pass
              </Link>
            )}
            {role === "admin" && (
              <Link
                href="/admin/scanner"
                className="hidden items-center gap-2 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-600 sm:inline-flex"
              >
                <ScanLine className="h-4 w-4" /> Scan Pass
              </Link>
            )}
            <Link
              href={notifHref}
              className="relative grid h-10 w-10 place-items-center rounded-xl border"
              aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
            >
              <Bell className="h-4 w-4" />
              {unread > 0 && (
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-slate-950">
                  {unread}
                </span>
              )}
            </Link>
            <div className="hidden items-center gap-2.5 rounded-xl border px-2.5 py-1.5 sm:flex">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-amber-400 to-emerald-500 text-xs font-black text-slate-950">
                {user.name
                  .split(" ")
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")}
              </span>
              <div className="leading-tight">
                <p className="text-xs font-bold">{user.name}</p>
                <p className="text-[10px] text-muted-foreground">{user.sub}</p>
              </div>
            </div>
            <form action={logoutAction}>
              <button className="grid h-10 w-10 place-items-center rounded-xl border hover:bg-muted" aria-label="Log out" title="Log out">
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

type NavItem = (typeof NAV)[keyof typeof NAV][number];

/** Role-specific navigation, theme switch and help box. */
function Sidebar({
  items,
  roleLabel,
  pathname,
  unread,
  messName,
  onNavigate,
}: {
  items: NavItem[];
  roleLabel: string;
  pathname: string;
  unread: number;
  messName: string;
  onNavigate: () => void;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col justify-between border-r border-slate-800 bg-slate-900 p-4 text-slate-300 dark:bg-slate-950">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between p-2 pb-4">
          <Link href={items[0].href} className="flex items-center gap-3" onClick={onNavigate}>
            <Logo />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-extrabold tracking-tight text-white">
                  Smart<span className="text-emerald-400">Mess</span>
                </span>
                <span className="rounded border border-emerald-500/30 bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                  {roleLabel}
                </span>
              </div>
              <p className="text-[11px] font-medium tracking-wide text-slate-400">Campus Dining OS</p>
            </div>
          </Link>
          <button
            className="grid h-10 w-10 place-items-center rounded-xl hover:bg-slate-800 lg:hidden"
            onClick={onNavigate}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav aria-label={`${roleLabel} navigation`} className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-1 py-1">
          {items.map((item) => {
            const active = pathname === item.href || (item.href !== "/warden" && pathname.startsWith(item.href + "/"));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "group flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-3 text-xs font-semibold transition",
                  active ? "bg-amber-400 font-bold text-slate-950" : "text-slate-300 hover:bg-slate-800/70 hover:text-white",
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn("h-4 w-4 shrink-0", active ? "stroke-[2.5] text-slate-950" : "text-slate-400 group-hover:text-amber-400")}
                  />
                  {item.label}
                </span>
                {item.badge && unread > 0 && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-bold",
                      active ? "bg-slate-950 text-amber-400" : "bg-amber-400 text-slate-950",
                    )}
                  >
                    {unread}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="mt-4 space-y-3">
        <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-800/40 px-3 py-2">
          <span className="text-xs font-semibold">Theme</span>
          <ThemeToggle />
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-800/40 p-3">
          <p className="flex items-center gap-2 text-xs font-bold text-white">
            <Headphones className="h-4 w-4 text-amber-400" /> NEED ASSISTANCE?
          </p>
          <p className="mt-1 text-[11px] text-slate-400">Contact the mess office or your warden anytime.</p>
          <div className="mt-2 flex items-center justify-between text-[11px] font-semibold">
            <span>{messName}</span>
            <span className="rounded bg-slate-700 px-1.5 py-0.5 font-mono text-amber-300">Ext. 204</span>
          </div>
        </div>
      </div>
    </div>
  );
}
