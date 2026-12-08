/** Dashboard panels below the hero: stat cards, today's menu board, attendance chart, activity and shortcuts. */
import Link from "next/link";
import { Wallet, UtensilsCrossed, Star, AlertCircle, QrCode, MessageSquarePlus, Clock3, Landmark, ChefHat } from "lucide-react";
import { db } from "@/lib/db";
import { avgRating, cutoffPassed, isOptedOut, menuFor, notificationsFor, studentStats } from "@/lib/logic";
import { fmtSlotTime, relative, today } from "@/lib/time";
import { Badge, Card, CardHeader, Progress, StatCard, btn } from "@/components/ui";
import { DishCard } from "@/components/dish-card";
import { MealToggle, NewComplaintButton, TopUpButton, LeaveButton } from "@/components/student";
import { SimpleBar } from "@/components/charts";
import { cn, inr } from "@/lib/utils";
import type { Student } from "./hero";

type Stats = ReturnType<typeof studentStats>;

/** Meals, wallet, ratings and open complaints at a glance. */
export function StatCards({ u, s, subscribed }: { u: Student; s: Stats; subscribed: boolean }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Meals this month"
        value={
          <>
            {s.mealsThisMonth} <span className="text-base text-muted-foreground">/ {s.possible}</span>
          </>
        }
        icon={<UtensilsCrossed className="h-4 w-4" />}
        sub="Meals scanned at the counter"
      >
        <div className="mt-2 flex justify-between text-[11px] font-semibold">
          <span>Attendance rate</span>
          <span>{s.attendance}%</span>
        </div>
        <Progress value={s.attendance} />
      </StatCard>
      <StatCard
        label="Current balance"
        value={inr(u.wallet)}
        icon={<Wallet className="h-4 w-4" />}
        tone="green"
        sub={subscribed ? `Monthly plan till ${u.planValidUntil}` : `Pay-per-meal • spent ${inr(s.spent)} this month`}
      >
        <TopUpButton className={cn(btn.ghost, btn.sm, "mt-3")} label="Top Up" />
      </StatCard>
      <StatCard
        label="Average rating"
        value={
          <>
            {s.avgRating || "—"} <span className="text-base text-muted-foreground">/ 5</span>
          </>
        }
        icon={<Star className="h-4 w-4" />}
        tone="violet"
        sub={`${s.ratingsCount} meals rated by you`}
      >
        <Link href="/student/feedback" className={cn(btn.ghost, btn.sm, "mt-3")}>
          Rate served food
        </Link>
      </StatCard>
      <StatCard
        label="Pending complaints"
        value={s.openComplaints.length}
        icon={<AlertCircle className="h-4 w-4" />}
        tone="red"
        sub={s.openComplaints[0] ? `#${s.openComplaints[0].code} ${s.openComplaints[0].status.replace("_", " ")}` : "All clear"}
      >
        <Link href="/student/complaints" className={cn(btn.ghost, btn.sm, "mt-3")}>
          View ticket status
        </Link>
      </StatCard>
    </div>
  );
}

/** Today's four meals with an Eat / Skip toggle on each. */
export function TodayMenuBoard({ u, subscribed }: { u: Student; subscribed: boolean }) {
  const d = db();
  const t = today();
  const todayMenu = menuFor(t);
  return (
    <Card>
      <CardHeader
        title="Today's 4-Meal Menu Board"
        subtitle={`${d.settings.messName} • tap Eat / Skip before each cutoff`}
        right={
          <Link href="/student/menu" className={cn(btn.ghost, btn.sm)}>
            Explore 7-day menu
          </Link>
        }
      />
      <div className="grid gap-4 p-5 pt-2 sm:grid-cols-2 xl:grid-cols-4">
        {todayMenu.map(({ slot, dish, entry }) =>
          dish ? (
            <DishCard
              key={slot}
              dish={dish}
              slot={slot}
              rating={avgRating(dish.id)}
              special={entry?.special}
              time={`${fmtSlotTime(d.settings.slots[slot].start)} – ${fmtSlotTime(d.settings.slots[slot].end)}`}
            >
              <MealToggle
                compact
                date={t}
                slot={slot}
                eating={!isOptedOut(u.id, t, slot)}
                locked={cutoffPassed(t, slot)}
                rebate={subscribed ? d.settings.skipRebate[slot] : 0}
                cutoffLabel={fmtSlotTime(d.settings.slots[slot].cutoff)}
              />
            </DishCard>
          ) : null,
        )}
      </div>
    </Card>
  );
}

/** Last 7 days of attendance next to the latest notifications. */
export function AttendanceAndActivity({ u, s }: { u: Student; s: Stats }) {
  const notes = notificationsFor(u).slice(0, 4);
  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <Card className="xl:col-span-2">
        <CardHeader
          title="My Meal Attendance"
          subtitle="Meals eaten per day, last 7 days (out of 4)"
          right={<Badge tone="amber">Avg {Math.round(s.week.reduce((a, w) => a + w.pct, 0) / 7)}%</Badge>}
        />
        <div className="px-3 pb-4">
          <SimpleBar
            data={s.week.map((w) => ({ ...w, fill: w.today ? "#fbbf24" : "#64748b" }))}
            x="day"
            y="pct"
            unit="%"
            yMax={100}
            name="Attendance"
          />
        </div>
      </Card>
      <Card>
        <CardHeader
          title="Recent Activity"
          subtitle="Your latest mess events"
          right={
            <Link href="/student/notifications" className="text-xs font-bold text-amber-500">
              View all
            </Link>
          }
        />
        <ul className="space-y-3 px-5 pb-5">
          {notes.map((n) => (
            <li key={n.id} className="flex gap-3">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
              <div>
                <p className="text-sm font-semibold">{n.title}</p>
                <p className="text-[11px] text-muted-foreground">{relative(n.at)}</p>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/** Shortcuts to the most used student actions, plus the food-saved note. */
export function QuickActions({ subscribed, savedKg }: { subscribed: boolean; savedKg: number }) {
  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <Card className="xl:col-span-2">
        <CardHeader title="Quick Actions" subtitle="Frequently used mess shortcuts" />
        <div className="grid grid-cols-2 gap-3 p-5 pt-1 md:grid-cols-3">
          <Link
            href="/student/pass"
            className="flex items-center gap-3 rounded-2xl bg-violet-500/10 p-4 text-sm font-bold hover:bg-violet-500/20"
          >
            <QrCode className="h-5 w-5 text-violet-500" /> Meal Pass (QR)
          </Link>
          <LeaveButton
            className="flex items-center gap-3 rounded-2xl bg-emerald-500/10 p-4 text-sm font-bold hover:bg-emerald-500/20 [&>svg]:text-emerald-500"
            rebateNote={subscribed ? "Rebates are credited to your wallet." : "You won't be charged for them."}
          />
          <NewComplaintButton className="flex items-center gap-3 rounded-2xl bg-rose-500/10 p-4 text-sm font-bold hover:bg-rose-500/20 [&>svg]:text-rose-500" />
          <TopUpButton className="flex items-center gap-3 rounded-2xl bg-sky-500/10 p-4 text-sm font-bold hover:bg-sky-500/20 [&>svg]:text-sky-500" />
          <Link
            href="/student/crowd"
            className="flex items-center gap-3 rounded-2xl bg-amber-400/10 p-4 text-sm font-bold hover:bg-amber-400/20"
          >
            <Clock3 className="h-5 w-5 text-amber-500" /> Best Time to Go
          </Link>
          <Link
            href="/student/feedback"
            className="flex items-center gap-3 rounded-2xl bg-orange-500/10 p-4 text-sm font-bold hover:bg-orange-500/20"
          >
            <MessageSquarePlus className="h-5 w-5 text-orange-500" /> Give Feedback
          </Link>
        </div>
      </Card>
      <Card className="relative overflow-hidden border-slate-800 bg-slate-900 p-6 text-white">
        <p className="eyebrow">Chef&apos;s special today</p>
        <h3 className="mt-2 text-2xl font-black">Enjoy your meals!</h3>
        <p className="text-sm text-slate-300">Healthy food. Happy you.</p>
        <p className="mt-3 text-xs text-slate-400">
          Every meal you skip in advance means less food cooked and thrown away. You&apos;ve saved ~{savedKg} kg so far.
        </p>
        <div className="mt-4 flex gap-2">
          <Link href="/student/menu" className={cn(btn.primary, btn.sm)}>
            <ChefHat className="h-3.5 w-3.5" /> Explore Menu
          </Link>
          <Link href="/student/transparency" className={cn(btn.ghost, btn.sm, "border-slate-700")}>
            <Landmark className="h-3.5 w-3.5" /> Mess accounts
          </Link>
        </div>
        <span className="absolute -bottom-6 -right-4 text-[7rem] opacity-30">👨‍🍳</span>
      </Card>
    </div>
  );
}
