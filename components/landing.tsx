/** Sections of the public landing page. Data is computed once in app/page.tsx and passed down. */
import Link from "next/link";
import { ArrowRight, QrCode, Receipt, Clock3, CalendarX2, ShoppingCart, ShieldAlert, Landmark, Wallet, BarChart3, Package, MessageSquareWarning, Sparkles } from "lucide-react";
import type { db } from "@/lib/db";
import { avgRating, type crowdProfile, type currentOrNextSlot, type finance, type menuFor } from "@/lib/logic";
import { fmtHM, fmtSlotTime, today } from "@/lib/time";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/client-ui";
import { DishCard } from "@/components/dish-card";
import { DishArt, btn } from "@/components/ui";
import { SLOTS } from "@/lib/types";
import { cap, cn, inr } from "@/lib/utils";

export type LandingData = {
  d: ReturnType<typeof db>;
  menu: ReturnType<typeof menuFor>;
  next: ReturnType<typeof currentOrNextSlot>;
  nextDish: ReturnType<typeof menuFor>[number]["dish"];
  fin: ReturnType<typeof finance>;
  crowd: ReturnType<typeof crowdProfile>;
  totalMeals: number;
  ratings: string;
};

const STANDOUT = [
  { icon: QrCode, t: "Moving QR pass", b: "Your pass changes every 30 seconds and is signed for you alone. A screenshot shared on WhatsApp stops working within a minute.", star: true },
  { icon: Receipt, t: "“Why was I charged?”", b: "Every wallet deduction shows the exact scan time, gate, meal and dish — with a one-click dispute that refunds you if upheld.", star: true },
  { icon: Clock3, t: "Best time to go", b: "Crowd levels for every 10 minutes, learned from real scans. Walk in during the green window and skip the queue.", star: true },
  { icon: CalendarX2, t: "Cancel & get money back", b: "Skip a meal before its cutoff and monthly subscribers get a rebate in their wallet. Fewer plates cooked, less waste." },
  { icon: ShoppingCart, t: "Forecast → shopping list", b: "Tomorrow's headcount forecast is multiplied by each recipe to produce exactly what the kitchen needs to buy." },
  { icon: ShieldAlert, t: "48-hour escalation", b: "Complaints not resolved in 48 hours go to the warden automatically, with a visible countdown on every ticket." },
  { icon: Landmark, t: "Open-books board", b: "Monthly income, expenses and food wastage are shown to every student. No more guessing where the fees go." },
];

const CORE = [
  { icon: Wallet, t: "Monthly plan or pay-per-meal", b: "Students pick a subscription or a prepaid wallet. Top up via UPI, card or net banking." },
  { icon: BarChart3, t: "Usage analytics", b: "Personal meal history and attendance for students; daily turnout and peak-hour charts for managers." },
  { icon: MessageSquareWarning, t: "Complaints & ratings", b: "Ticketed complaints with remarks and SLA, plus verified 1–5★ ratings for meals you actually ate." },
  { icon: Package, t: "Inventory & wastage", b: "Stock levels with low-stock alerts, purchases booked as expenses, and per-meal wastage logs." },
];

/** Sticky top bar with section links and sign-in. */
export function LandingNav() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="container flex h-16 items-center gap-3 sm:gap-6">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo />
          <span className="text-base font-black tracking-tight sm:text-lg">Smart<span className="text-emerald-500">Mess</span></span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-semibold text-muted-foreground lg:flex">
          <a href="#menu" className="hover:text-foreground">Today&apos;s Menu</a>
          <a href="#features" className="hover:text-foreground">Features</a>
          <a href="#how" className="hover:text-foreground">How It Works</a>
          <a href="#books" className="hover:text-foreground">Open Books</a>
          <a href="#faq" className="hover:text-foreground">FAQ</a>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle compact />
          <Link href="/login" className="hidden rounded-xl px-3 py-2 text-sm font-semibold hover:bg-muted sm:block">Log In</Link>
          <Link href="/login" className={cn(btn.primary, "shrink-0 px-3 sm:px-4")}><span className="hidden min-[380px]:inline">Get Started</span><span className="min-[380px]:hidden">Start</span> <ArrowRight className="hidden h-4 w-4 min-[380px]:block" aria-hidden="true" /></Link>
        </div>
      </div>
    </header>
  );
}

/** Headline, key numbers and the next meal on the menu. */
export function Hero({ d, next, nextDish, fin, crowd, totalMeals, ratings }: LandingData) {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(251,191,36,0.15),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(16,185,129,0.12),transparent_55%)]" />
      <div className="container relative grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-xs font-bold text-amber-600 dark:text-amber-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" /> {next.serving ? "Now serving" : "Up next"}: {cap(next.slot)} at {fmtSlotTime(d.settings.slots[next.slot].start)}
          </span>
          <h1 className="mt-5 text-5xl font-black leading-[1.05] tracking-tight sm:text-6xl">
            Smart Campus Dining.<br />
            <span className="bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-400 bg-clip-text text-transparent">Fair Bills. Zero Waste.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            SmartMess replaces paper registers with a rotating QR meal pass, flexible plans and wallets, live crowd insights, complaints that can&apos;t be ignored, and a public ledger of where every rupee goes.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#menu" className={btn.primary}>Explore Today&apos;s Menu <ArrowRight className="h-4 w-4" /></a>
            <Link href="/login" className={btn.ghost}><Sparkles className="h-4 w-4 text-amber-500" /> Try Demo Accounts</Link>
          </div>
          <div className="mt-10 grid max-w-lg grid-cols-3 gap-4">
            <div><p className="text-2xl font-black">{totalMeals.toLocaleString("en-IN")}+</p><p className="text-xs text-muted-foreground">Meals verified by QR</p></div>
            <div><p className="text-2xl font-black">{ratings} ★</p><p className="text-xs text-muted-foreground">Avg verified rating</p></div>
            <div><p className="text-2xl font-black">{fin.wastagePct}%</p><p className="text-xs text-muted-foreground">Food wasted this month</p></div>
          </div>
        </div>
        {/* Hero visual */}
        <div className="relative mx-auto w-full max-w-md">
          {nextDish && (
            <div className="card overflow-hidden">
              <DishArt emoji={nextDish.emoji} veg={nextDish.veg} image={nextDish.image} alt={nextDish.name} className="h-64 rounded-none [&>span:first-child]:text-8xl" priority />
              <div className="p-5">
                <p className="eyebrow">{cap(next.slot)} • ★ {avgRating(nextDish.id)}</p>
                <p className="mt-1 text-xl font-black">{nextDish.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">{nextDish.description}</p>
                <p className="mt-2 text-xs font-semibold text-muted-foreground">{nextDish.kcal} kcal • {nextDish.protein}g protein</p>
              </div>
            </div>
          )}
          <div className="card absolute -left-6 -top-6 hidden w-48 p-3 sm:block">
            <p className="flex items-center gap-2 text-xs font-bold"><QrCode className="h-4 w-4 text-emerald-500" /> Pass refreshes in 24s</p>
            <div className="mt-2 h-1.5 rounded-full bg-muted"><div className="h-full w-4/5 rounded-full bg-amber-400" /></div>
          </div>
          <div className="card absolute -bottom-6 -right-4 hidden w-56 p-3 sm:block">
            <p className="flex items-center gap-2 text-xs font-bold"><Clock3 className="h-4 w-4 text-amber-500" /> Best time for {next.slot}</p>
            <p className="mt-1 text-lg font-black text-emerald-500">{fmtHM(crowd.best.from)} – {fmtHM(crowd.best.to)}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Today's four meals with ratings from students who ate them. */
export function TodayMenu({ d, menu }: Pick<LandingData, "d" | "menu">) {
  return (
    <section id="menu" className="container py-16">
      <p className="eyebrow">Live campus dining chart</p>
      <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Today&apos;s Mess Menu</h2>
      <p className="mt-2 max-w-2xl text-muted-foreground">{d.settings.messName} • four meals a day, ratings from students who actually ate them.</p>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {menu.map(({ slot, dish, entry }) => dish && (
          <DishCard key={slot} dish={dish} slot={slot} rating={avgRating(dish.id)} special={entry?.special} time={`${fmtSlotTime(d.settings.slots[slot].start)} – ${fmtSlotTime(d.settings.slots[slot].end)}`} />
        ))}
      </div>
    </section>
  );
}

/** Stand-out features first, then the core ones. */
export function Features() {
  return (
    <section id="features" className="border-y bg-muted/30 py-16">
      <div className="container">
        <p className="eyebrow">What makes it different</p>
        <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Built for trust, not just tracking</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {STANDOUT.map(({ icon: Icon, t: title, b, star }) => (
            <div key={title} className={cn("card p-6", star && "border-amber-400/50 bg-gradient-to-br from-amber-400/10 to-transparent")}>
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-400/15 text-amber-500"><Icon className="h-5 w-5" /></span>
                {star && <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">★ STAND-OUT</span>}
              </div>
              <h3 className="mt-4 text-lg font-black">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{b}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {CORE.map(({ icon: Icon, t: title, b }) => (
            <div key={title} className="rounded-2xl border p-5">
              <Icon className="h-5 w-5 text-emerald-500" />
              <h3 className="mt-3 font-bold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{b}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Plan → forecast → scan → improve. */
export function HowItWorks() {
  return (
    <section id="how" className="container py-16">
      <p className="eyebrow">Dual-portal workflow</p>
      <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Engineered for diners and kitchens</h2>
      <div className="mt-8 grid gap-5 md:grid-cols-4">
        {[
          ["1", "Plan", "Students mark Eat / Skip before each cutoff, or apply leave for several days."],
          ["2", "Forecast", "The kitchen sees tomorrow's plates per meal and an auto-built shopping list."],
          ["3", "Scan", "At the counter, the rotating QR is verified and the plan or wallet is charged instantly."],
          ["4", "Improve", "Ratings, complaints, wastage and finances flow into dashboards and the public board."],
        ].map(([n, title, b]) => (
          <div key={n} className="card p-6">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-slate-900 text-lg font-black text-amber-400 dark:bg-slate-800">{n}</span>
            <h3 className="mt-4 text-lg font-black">{title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{b}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** This month's mess accounts, visible to every student. */
export function OpenBooks({ fin }: Pick<LandingData, "fin">) {
  return (
    <section id="books" className="bg-slate-900 py-16 text-white">
      <div className="container grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="eyebrow">Open books</p>
          <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Every student can see the mess accounts</h2>
          <p className="mt-3 text-slate-300">Income, expenses and wastage are computed live from the ledger — every scan, top-up, rebate, purchase and salary — and shown to all residents.</p>
          <Link href="/login" className={cn(btn.primary, "mt-6")}>See the full board <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[
            ["Income this month", inr(fin.income), "text-emerald-400"],
            ["Expenses", inr(fin.expense), "text-rose-400"],
            ["Meals served", fin.mealsServed.toLocaleString("en-IN"), "text-amber-400"],
            ["Food wasted", `${fin.leftover} kg (${fin.wastagePct}%)`, "text-sky-400"],
          ].map(([k, v, c]) => (
            <div key={k} className="rounded-2xl border border-slate-700 bg-slate-800/50 p-5">
              <p className="text-xs font-bold uppercase text-slate-400">{k}</p>
              <p className={cn("mt-2 text-2xl font-black", c)}>{v}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Serving times, cutoffs, prices and common questions. */
export function TimingsFaq({ d }: Pick<LandingData, "d">) {
  return (
    <section id="faq" className="container grid gap-8 py-16 lg:grid-cols-2">
      <div className="card p-6">
        <p className="eyebrow">Serving schedule</p>
        <h2 className="mt-1 text-2xl font-black">Dining timings</h2>
        <div className="mt-4 divide-y">
          {SLOTS.map((s) => {
            const c = d.settings.slots[s];
            return (
              <div key={s} className="flex items-center justify-between py-3">
                <div><p className="font-bold">{cap(s)}</p><p className="text-xs text-muted-foreground">Cancel by {fmtSlotTime(c.cutoff)} • ₹{d.settings.mealPrices[s]} per meal</p></div>
                <p className="text-sm font-semibold">{fmtSlotTime(c.start)} – {fmtSlotTime(c.end)}</p>
              </div>
            );
          })}
        </div>
      </div>
      <div>
        <p className="eyebrow">FAQ</p>
        <h2 className="mt-1 text-2xl font-black">Common questions</h2>
        <div className="mt-4 space-y-3">
          {[
            ["Can a friend use a screenshot of my pass?", "No. The code changes every 30 seconds and the scanner rejects anything older than one window. Each meal can also be scanned only once."],
            ["What if I'm charged for a meal I didn't eat?", "Open Payments, click “Why was I charged?” to see the scan time and gate, then dispute it in one click. Upheld disputes are refunded to your wallet."],
            ["How do refunds for skipped meals work?", "On the monthly plan, cancelling a meal before its cutoff credits a rebate to your wallet. On pay-per-meal you're simply not charged."],
            ["What happens if my complaint is ignored?", "Every ticket has a 48-hour timer. If it isn't resolved, it's escalated to the hostel warden automatically."],
            ["I lost my phone — can someone use my pass?", "Log in anywhere and press “Reset my pass”. All other devices showing your code stop working instantly."],
          ].map(([q, a]) => (
            <details key={q} className="card group p-4">
              <summary className="cursor-pointer list-none font-bold">{q}<span className="float-right text-amber-500 transition group-open:rotate-45">+</span></summary>
              <p className="mt-2 text-sm text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Footer with the mess name and date. */
export function LandingFooter({ d }: Pick<LandingData, "d">) {
  return (
    <footer className="border-t py-8">
      <div className="container flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-2"><Logo className="h-8 w-8" /> SmartMess — Smart & Transparent Campus Mess Management</span>
        <span>{d.settings.messName} • {today()}</span>
      </div>
    </footer>
  );
}
