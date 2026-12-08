import { requireUser } from "@/lib/auth";
import { crowdLevel, crowdProfile, currentOrNextSlot, hasActivePlan, menuFor, smartSuggestions, studentStats } from "@/lib/logic";
import { cap, must } from "@/lib/utils";
import { DashboardHeader, NextMealHero, SmartSuggestions } from "./_components/hero";
import { AttendanceAndActivity, QuickActions, StatCards, TodayMenuBoard } from "./_components/panels";

/** Student home: next meal, personal suggestions, stats, today's menu and recent activity. */
export default async function StudentDashboard() {
  const u = await requireUser(["student"]);
  const s = studentStats(u);
  const smart = smartSuggestions(u);
  const next = currentOrNextSlot();
  const nextMenu = must(
    menuFor(next.date).find((m) => m.slot === next.slot),
    "menu entry",
  );
  const subscribed = hasActivePlan(u);
  const crowd = crowdProfile(next.slot);

  return (
    <div className="space-y-6">
      <DashboardHeader u={u} attendance={s.attendance} />

      {nextMenu.dish && <NextMealHero u={u} next={next} dish={nextMenu.dish} />}

      {smart.items.length > 0 && <SmartSuggestions u={u} smart={smart} />}

      <StatCards u={u} s={s} subscribed={subscribed} />
      <TodayMenuBoard u={u} subscribed={subscribed} />
      <AttendanceAndActivity u={u} s={s} />
      <QuickActions subscribed={subscribed} savedKg={s.savedKg} />
      <p className="text-center text-[11px] text-muted-foreground">
        Crowd right now for {cap(next.slot)}: {crowdLevel(crowd.live, crowd.max).label} ({crowd.live} entries in the last 10 min)
      </p>
    </div>
  );
}
