/** Top of the student dashboard: greeting, next meal and personal suggestions. */
import Link from "next/link";
import { CalendarDays, TrendingUp, Wallet, QrCode, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  avgRating,
  crowdProfile,
  currentOrNextSlot,
  cutoffPassed,
  hasActivePlan,
  isOptedOut,
  menuFor,
  smartSuggestions,
} from "@/lib/logic";
import { fmtHM, fmtSlotTime, prettyDate, today } from "@/lib/time";
import { Card, CardHeader, DishArt, btn } from "@/components/ui";
import { MealToggle, TopUpButton } from "@/components/student";
import { cn, inr } from "@/lib/utils";

export type Student = Awaited<ReturnType<typeof requireUser>>;
type Next = ReturnType<typeof currentOrNextSlot>;
type Dish = NonNullable<ReturnType<typeof menuFor>[number]["dish"]>;

/** The next meal: dish, timings, best time to go, and the student's own Eat / Skip toggle. */
export function NextMealHero({ u, next, dish }: { u: Student; next: Next; dish: Dish }) {
  const d = db();
  const cfg = d.settings.slots[next.slot];
  const crowd = crowdProfile(next.slot);
  const eating = !isOptedOut(u.id, next.date, next.slot);
  const subscribed = hasActivePlan(u);
  return (
    <Card className="relative overflow-hidden border-slate-800 bg-slate-900 text-white dark:bg-slate-900">
      <div className="absolute inset-y-0 right-0 hidden w-1/2 md:block">
        <DishArt
          emoji={dish.emoji}
          veg={dish.veg}
          image={dish.image}
          alt={dish.name}
          className="h-full w-full rounded-none opacity-80 [&>span:first-child]:text-[9rem]"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-900/60 to-transparent" />
      </div>
      <div className="relative p-6 sm:p-8 md:max-w-[65%]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-black uppercase text-slate-950">
            {next.serving ? "Serving now" : "Upcoming meal"}: {next.slot}
          </span>
          <span className="rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-bold">
            ⏱ {fmtSlotTime(cfg.start)} – {fmtSlotTime(cfg.end)}
          </span>
          <span
            className={cn(
              "rounded-lg border px-2.5 py-1 text-[11px] font-bold",
              crowd.live > crowd.max * 0.75 ? "border-rose-500/40 text-rose-300" : "border-emerald-500/40 text-emerald-300",
            )}
          >
            👥 Best time: {fmtHM(crowd.best.from)}
          </span>
        </div>
        <p className="mt-5 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-400">
          {dish.veg ? "Pure vegetarian" : "Non-veg"} main • ★ {avgRating(dish.id)}
        </p>
        <h2 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">{dish.name}</h2>
        <p className="mt-2 max-w-xl text-sm text-slate-300">{dish.description}</p>
        <p className="mt-2 text-xs text-slate-400">
          {dish.kcal} kcal • {dish.protein}g protein • {d.settings.messName}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-700 bg-slate-800/50 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold text-slate-300">Your status:</span>
            <MealToggle
              date={next.date}
              slot={next.slot}
              eating={eating}
              locked={cutoffPassed(next.date, next.slot)}
              rebate={subscribed ? d.settings.skipRebate[next.slot] : 0}
              cutoffLabel={fmtSlotTime(cfg.cutoff)}
            />
          </div>
          <Link href="/student/pass" className={btn.primary}>
            <QrCode className="h-4 w-4" /> Show QR Meal Pass
          </Link>
        </div>
      </div>
    </Card>
  );
}

/** Personal suggestions learned from this student's own last 4 weeks of scans, cancellations and ratings. */
export function SmartSuggestions({ u, smart }: { u: Student; smart: ReturnType<typeof smartSuggestions> }) {
  const d = db();
  const subscribed = hasActivePlan(u);
  return (
    <Card>
      <CardHeader
        title={
          <span id="smart-title" className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-500" aria-hidden="true" /> Smart suggestions for you
          </span>
        }
        subtitle={`Learned from your own scans, cancellations and ratings over the last 4 weeks • you'll likely eat ~${smart.expectedMeals} of your next ${smart.upcomingCount} meals`}
      />
      <ul className="grid gap-3 p-5 pt-1 md:grid-cols-2">
        {smart.items.map((it, i) => (
          <li
            key={i}
            className={cn(
              "flex flex-col gap-2 rounded-2xl border p-4",
              it.tone === "red"
                ? "border-rose-500/40 bg-rose-500/5"
                : it.tone === "amber"
                  ? "border-amber-400/40 bg-amber-400/5"
                  : "border-emerald-500/40 bg-emerald-500/5",
            )}
          >
            <h3 className="text-sm font-bold">{it.title}</h3>
            <p className="text-xs text-muted-foreground">{it.detail}</p>
            {it.date && it.slot && (
              <div className="mt-1">
                <MealToggle
                  compact
                  date={it.date}
                  slot={it.slot}
                  eating={!isOptedOut(u.id, it.date, it.slot)}
                  locked={cutoffPassed(it.date, it.slot)}
                  rebate={subscribed ? d.settings.skipRebate[it.slot] : 0}
                  cutoffLabel={fmtSlotTime(d.settings.slots[it.slot].cutoff)}
                />
              </div>
            )}
            {it.kind === "topup" && it.tone !== "green" && <TopUpButton className={cn(btn.primary, btn.sm, "self-start")} label="Top Up" />}
            {it.kind === "plan" && (
              <Link href="/student/payments" className={cn(btn.ghost, btn.sm, "self-start")}>
                Compare plans
              </Link>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Greeting with today's date, this month's turnout and the wallet balance. */
export function DashboardHeader({ u, attendance }: { u: Student; attendance: number }) {
  const d = db();
  const t = today();
  const hour = Number(new Date().toLocaleString("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  const greet = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
  const dayOfYear = Math.floor((Date.parse(t) - Date.parse(t.slice(0, 4) + "-01-01")) / 86400000) + 1;
  return (
    <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
      <div>
        <p className="eyebrow">✦ Student Mess Portal</p>
        <h1 className="mt-1.5 text-3xl font-black tracking-tight sm:text-4xl">
          {greet}, {u.name.split(" ")[0]}! 👋
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">Here&apos;s what&apos;s happening in your mess today at {d.settings.messName}.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card className="col-span-2 flex items-center gap-3 p-3 sm:col-span-1">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-400/15 text-amber-500">
            <CalendarDays className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold">{prettyDate(t)}</p>
            <p className="text-[11px] text-muted-foreground">
              Day {dayOfYear} of {t.slice(0, 4)}
            </p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/15 text-emerald-500">
            <TrendingUp className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold">{attendance}% Turnout</p>
            <p className="text-[11px] text-muted-foreground">This month</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-500/15 text-sky-500">
            <Wallet className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold">{inr(u.wallet)}</p>
            <p className="text-[11px] text-muted-foreground">Dining balance</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
