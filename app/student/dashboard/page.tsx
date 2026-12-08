import Link from "next/link";
import { CalendarDays, TrendingUp, Wallet, UtensilsCrossed, Star, AlertCircle, QrCode, MessageSquarePlus, Clock3, Landmark, ChefHat, Sparkles } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { avgRating, crowdLevel, crowdProfile, currentOrNextSlot, cutoffPassed, hasActivePlan, isOptedOut, menuFor, notificationsFor, smartSuggestions, studentStats } from "@/lib/logic";
import { fmtHM, fmtSlotTime, prettyDate, relative, today } from "@/lib/time";
import { Badge, Card, CardHeader, DishArt, Progress, StatCard, btn } from "@/components/ui";
import { DishCard } from "@/components/dish-card";
import { MealToggle, NewComplaintButton, TopUpButton, LeaveButton } from "@/components/student";
import { SimpleBar } from "@/components/charts";
import { cap, cn, inr } from "@/lib/utils";

/** Student home: next meal, personal suggestions, stats, today's menu and recent activity. */
export default async function StudentDashboard() {
  const u = await requireUser(["student"]);
  const d = db();
  const s = studentStats(u);
  const smart = smartSuggestions(u);
  const t = today();
  const next = currentOrNextSlot();
  const nextMenu = menuFor(next.date).find((m) => m.slot === next.slot)!;
  const subscribed = hasActivePlan(u);
  const crowd = crowdProfile(next.slot);
  const todayMenu = menuFor(t);
  const notes = notificationsFor(u).slice(0, 4);

  return (
    <div className="space-y-6">
      <DashboardHeader u={u} attendance={s.attendance} />

      {nextMenu.dish && <NextMealHero u={u} next={next} dish={nextMenu.dish} />}

      {smart.items.length > 0 && <SmartSuggestions u={u} smart={smart} />}

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Meals this month" value={<>{s.mealsThisMonth} <span className="text-base text-muted-foreground">/ {s.possible}</span></>} icon={<UtensilsCrossed className="h-4 w-4" />} sub="Meals scanned at the counter">
          <div className="mt-2 flex justify-between text-[11px] font-semibold"><span>Attendance rate</span><span>{s.attendance}%</span></div>
          <Progress value={s.attendance} />
        </StatCard>
        <StatCard label="Current balance" value={inr(u.wallet)} icon={<Wallet className="h-4 w-4" />} tone="green" sub={subscribed ? `Monthly plan till ${u.planValidUntil}` : `Pay-per-meal • spent ${inr(s.spent)} this month`}>
          <TopUpButton className={cn(btn.ghost, btn.sm, "mt-3")} label="Top Up" />
        </StatCard>
        <StatCard label="Average rating" value={<>{s.avgRating || "—"} <span className="text-base text-muted-foreground">/ 5</span></>} icon={<Star className="h-4 w-4" />} tone="violet" sub={`${s.ratingsCount} meals rated by you`}>
          <Link href="/student/feedback" className={cn(btn.ghost, btn.sm, "mt-3")}>Rate served food</Link>
        </StatCard>
        <StatCard label="Pending complaints" value={s.openComplaints.length} icon={<AlertCircle className="h-4 w-4" />} tone="red" sub={s.openComplaints[0] ? `#${s.openComplaints[0].code} ${s.openComplaints[0].status.replace("_", " ")}` : "All clear"}>
          <Link href="/student/complaints" className={cn(btn.ghost, btn.sm, "mt-3")}>View ticket status</Link>
        </StatCard>
      </div>

      {/* Today's menu */}
      <Card>
        <CardHeader
          title="Today's 4-Meal Menu Board"
          subtitle={`${d.settings.messName} • tap Eat / Skip before each cutoff`}
          right={<Link href="/student/menu" className={cn(btn.ghost, btn.sm)}>Explore 7-day menu</Link>}
        />
        <div className="grid gap-4 p-5 pt-2 sm:grid-cols-2 xl:grid-cols-4">
          {todayMenu.map(({ slot, dish, entry }) =>
            dish ? (
              <DishCard key={slot} dish={dish} slot={slot} rating={avgRating(dish.id)} special={entry?.special} time={`${fmtSlotTime(d.settings.slots[slot].start)} – ${fmtSlotTime(d.settings.slots[slot].end)}`}>
                <MealToggle compact date={t} slot={slot} eating={!isOptedOut(u.id, t, slot)} locked={cutoffPassed(t, slot)} rebate={subscribed ? d.settings.skipRebate[slot] : 0} cutoffLabel={fmtSlotTime(d.settings.slots[slot].cutoff)} />
              </DishCard>
            ) : null,
          )}
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="My Meal Attendance" subtitle="Meals eaten per day, last 7 days (out of 4)" right={<Badge tone="amber">Avg {Math.round(s.week.reduce((a, w) => a + w.pct, 0) / 7)}%</Badge>} />
          <div className="px-3 pb-4">
            <SimpleBar data={s.week.map((w) => ({ ...w, fill: w.today ? "#fbbf24" : "#64748b" }))} x="day" y="pct" unit="%" yMax={100} name="Attendance" />
          </div>
        </Card>
        <Card>
          <CardHeader title="Recent Activity" subtitle="Your latest mess events" right={<Link href="/student/notifications" className="text-xs font-bold text-amber-500">View all</Link>} />
          <ul className="space-y-3 px-5 pb-5">
            {notes.map((n) => (
              <li key={n.id} className="flex gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                <div><p className="text-sm font-semibold">{n.title}</p><p className="text-[11px] text-muted-foreground">{relative(n.at)}</p></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Quick Actions" subtitle="Frequently used mess shortcuts" />
          <div className="grid grid-cols-2 gap-3 p-5 pt-1 md:grid-cols-3">
            <Link href="/student/pass" className="flex items-center gap-3 rounded-2xl bg-violet-500/10 p-4 text-sm font-bold hover:bg-violet-500/20"><QrCode className="h-5 w-5 text-violet-500" /> Meal Pass (QR)</Link>
            <LeaveButton className="flex items-center gap-3 rounded-2xl bg-emerald-500/10 p-4 text-sm font-bold hover:bg-emerald-500/20 [&>svg]:text-emerald-500" rebateNote={subscribed ? "Rebates are credited to your wallet." : "You won't be charged for them."} />
            <NewComplaintButton className="flex items-center gap-3 rounded-2xl bg-rose-500/10 p-4 text-sm font-bold hover:bg-rose-500/20 [&>svg]:text-rose-500" />
            <TopUpButton className="flex items-center gap-3 rounded-2xl bg-sky-500/10 p-4 text-sm font-bold hover:bg-sky-500/20 [&>svg]:text-sky-500" />
            <Link href="/student/crowd" className="flex items-center gap-3 rounded-2xl bg-amber-400/10 p-4 text-sm font-bold hover:bg-amber-400/20"><Clock3 className="h-5 w-5 text-amber-500" /> Best Time to Go</Link>
            <Link href="/student/feedback" className="flex items-center gap-3 rounded-2xl bg-orange-500/10 p-4 text-sm font-bold hover:bg-orange-500/20"><MessageSquarePlus className="h-5 w-5 text-orange-500" /> Give Feedback</Link>
          </div>
        </Card>
        <Card className="relative overflow-hidden border-slate-800 bg-slate-900 p-6 text-white">
          <p className="eyebrow">Chef&apos;s special today</p>
          <h3 className="mt-2 text-2xl font-black">Enjoy your meals!</h3>
          <p className="text-sm text-slate-300">Healthy food. Happy you.</p>
          <p className="mt-3 text-xs text-slate-400">Every meal you skip in advance means less food cooked and thrown away. You&apos;ve saved ~{s.savedKg} kg so far.</p>
          <div className="mt-4 flex gap-2">
            <Link href="/student/menu" className={cn(btn.primary, btn.sm)}><ChefHat className="h-3.5 w-3.5" /> Explore Menu</Link>
            <Link href="/student/transparency" className={cn(btn.ghost, btn.sm, "border-slate-700")}><Landmark className="h-3.5 w-3.5" /> Mess accounts</Link>
          </div>
          <span className="absolute -bottom-6 -right-4 text-[7rem] opacity-30">👨‍🍳</span>
        </Card>
      </div>
      <p className="text-center text-[11px] text-muted-foreground">Crowd right now for {cap(next.slot)}: {crowdLevel(crowd.live, crowd.max).label} ({crowd.live} entries in the last 10 min)</p>
    </div>
  );
}

type Student = Awaited<ReturnType<typeof requireUser>>;
type Next = ReturnType<typeof currentOrNextSlot>;
type Dish = NonNullable<ReturnType<typeof menuFor>[number]["dish"]>;

/** The next meal: dish, timings, best time to go, and the student's own Eat / Skip toggle. */
function NextMealHero({ u, next, dish }: { u: Student; next: Next; dish: Dish }) {
  const d = db();
  const cfg = d.settings.slots[next.slot];
  const crowd = crowdProfile(next.slot);
  const eating = !isOptedOut(u.id, next.date, next.slot);
  const subscribed = hasActivePlan(u);
  return (
    <Card className="relative overflow-hidden border-slate-800 bg-slate-900 text-white dark:bg-slate-900">
      <div className="absolute inset-y-0 right-0 hidden w-1/2 md:block">
        <DishArt emoji={dish.emoji} veg={dish.veg} image={dish.image} alt={dish.name} className="h-full w-full rounded-none opacity-80 [&>span:first-child]:text-[9rem]" priority />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-900/60 to-transparent" />
      </div>
      <div className="relative p-6 sm:p-8 md:max-w-[65%]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-black uppercase text-slate-950">{next.serving ? "Serving now" : "Upcoming meal"}: {next.slot}</span>
          <span className="rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-bold">⏱ {fmtSlotTime(cfg.start)} – {fmtSlotTime(cfg.end)}</span>
          <span className={cn("rounded-lg border px-2.5 py-1 text-[11px] font-bold", crowd.live > crowd.max * 0.75 ? "border-rose-500/40 text-rose-300" : "border-emerald-500/40 text-emerald-300")}>
            👥 Best time: {fmtHM(crowd.best.from)}
          </span>
        </div>
        <p className="mt-5 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-emerald-400">{dish.veg ? "Pure vegetarian" : "Non-veg"} main • ★ {avgRating(dish.id)}</p>
        <h2 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">{dish.name}</h2>
        <p className="mt-2 max-w-xl text-sm text-slate-300">{dish.description}</p>
        <p className="mt-2 text-xs text-slate-400">{dish.kcal} kcal • {dish.protein}g protein • {d.settings.messName}</p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-700 bg-slate-800/50 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold text-slate-300">Your status:</span>
            <MealToggle date={next.date} slot={next.slot} eating={eating} locked={cutoffPassed(next.date, next.slot)} rebate={subscribed ? d.settings.skipRebate[next.slot] : 0} cutoffLabel={fmtSlotTime(cfg.cutoff)} />
          </div>
          <Link href="/student/pass" className={btn.primary}><QrCode className="h-4 w-4" /> Show QR Meal Pass</Link>
        </div>
      </div>
    </Card>
  );
}

/** Personal suggestions learned from this student's own last 4 weeks of scans, cancellations and ratings. */
function SmartSuggestions({ u, smart }: { u: Student; smart: ReturnType<typeof smartSuggestions> }) {
  const d = db();
  const subscribed = hasActivePlan(u);
  return (
    <Card>
      <CardHeader
        title={<span id="smart-title" className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-amber-500" aria-hidden="true" /> Smart suggestions for you</span>}
        subtitle={`Learned from your own scans, cancellations and ratings over the last 4 weeks • you'll likely eat ~${smart.expectedMeals} of your next ${smart.upcomingCount} meals`}
      />
      <ul className="grid gap-3 p-5 pt-1 md:grid-cols-2">
        {smart.items.map((it, i) => (
          <li key={i} className={cn("flex flex-col gap-2 rounded-2xl border p-4", it.tone === "red" ? "border-rose-500/40 bg-rose-500/5" : it.tone === "amber" ? "border-amber-400/40 bg-amber-400/5" : "border-emerald-500/40 bg-emerald-500/5")}>
            <p className="text-sm font-bold">{it.title}</p>
            <p className="text-xs text-muted-foreground">{it.detail}</p>
            {it.date && it.slot && (
              <div className="mt-1"><MealToggle compact date={it.date} slot={it.slot} eating={!isOptedOut(u.id, it.date, it.slot)} locked={cutoffPassed(it.date, it.slot)} rebate={subscribed ? d.settings.skipRebate[it.slot] : 0} cutoffLabel={fmtSlotTime(d.settings.slots[it.slot].cutoff)} /></div>
            )}
            {it.kind === "topup" && it.tone !== "green" && <TopUpButton className={cn(btn.primary, btn.sm, "self-start")} label="Top Up" />}
            {it.kind === "plan" && <Link href="/student/payments" className={cn(btn.ghost, btn.sm, "self-start")}>Compare plans</Link>}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Greeting with today's date, this month's turnout and the wallet balance. */
function DashboardHeader({ u, attendance }: { u: Student; attendance: number }) {
  const d = db();
  const t = today();
  const hour = Number(new Date().toLocaleString("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  const greet = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
  const dayOfYear = Math.floor((Date.parse(t) - Date.parse(t.slice(0, 4) + "-01-01")) / 86400000) + 1;
  return (
    <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
      <div>
        <p className="eyebrow">✦ Student Mess Portal</p>
        <h1 className="mt-1.5 text-3xl font-black tracking-tight sm:text-4xl">{greet}, {u.name.split(" ")[0]}! 👋</h1>
        <p className="mt-2 text-sm text-muted-foreground">Here&apos;s what&apos;s happening in your mess today at {d.settings.messName}.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card className="col-span-2 flex items-center gap-3 p-3 sm:col-span-1">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-400/15 text-amber-500"><CalendarDays className="h-5 w-5" /></span>
          <div><p className="text-xs font-bold">{prettyDate(t)}</p><p className="text-[11px] text-muted-foreground">Day {dayOfYear} of {t.slice(0, 4)}</p></div>
        </Card>
        <Card className="flex items-center gap-3 p-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/15 text-emerald-500"><TrendingUp className="h-5 w-5" /></span>
          <div><p className="text-xs font-bold">{attendance}% Turnout</p><p className="text-[11px] text-muted-foreground">This month</p></div>
        </Card>
        <Card className="flex items-center gap-3 p-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-500/15 text-sky-500"><Wallet className="h-5 w-5" /></span>
          <div><p className="text-xs font-bold">{inr(u.wallet)}</p><p className="text-[11px] text-muted-foreground">Dining balance</p></div>
        </Card>
      </div>
    </div>
  );
}
