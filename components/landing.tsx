/** Sections of the public landing page. Data is computed once in app/page.tsx and passed down. */
import Link from "next/link";
import { ArrowRight, QrCode, Clock3, Sparkles } from "lucide-react";
import type { db } from "@/lib/db";
import { avgRating, type crowdProfile, type currentOrNextSlot, type finance, type menuFor } from "@/lib/logic";
import { fmtHM, fmtSlotTime } from "@/lib/time";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/client-ui";
import { DishCard } from "@/components/dish-card";
import { DishArt, btn } from "@/components/ui";
import { cap, cn } from "@/lib/utils";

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

/** Sticky top bar with section links and sign-in. */
export function LandingNav() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="container flex h-16 items-center gap-3 sm:gap-6">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo />
          <span className="text-base font-black tracking-tight sm:text-lg">
            Smart<span className="text-emerald-500">Mess</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-semibold text-muted-foreground lg:flex">
          <a href="#menu" className="hover:text-foreground">
            Today&apos;s Menu
          </a>
          <a href="#features" className="hover:text-foreground">
            Features
          </a>
          <a href="#how" className="hover:text-foreground">
            How It Works
          </a>
          <a href="#books" className="hover:text-foreground">
            Open Books
          </a>
          <a href="#faq" className="hover:text-foreground">
            FAQ
          </a>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle compact />
          <Link href="/login" className="hidden rounded-xl px-3 py-2 text-sm font-semibold hover:bg-muted sm:block">
            Log In
          </Link>
          <Link href="/login" className={cn(btn.primary, "shrink-0 px-3 sm:px-4")}>
            <span className="hidden min-[380px]:inline">Get Started</span>
            <span className="min-[380px]:hidden">Start</span> <ArrowRight className="hidden h-4 w-4 min-[380px]:block" aria-hidden="true" />
          </Link>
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
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" /> {next.serving ? "Now serving" : "Up next"}:{" "}
            {cap(next.slot)} at {fmtSlotTime(d.settings.slots[next.slot].start)}
          </span>
          <h1 className="mt-5 text-5xl font-black leading-[1.05] tracking-tight sm:text-6xl">
            Smart Campus Dining.
            <br />
            <span className="bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-400 bg-clip-text text-transparent">
              Fair Bills. Zero Waste.
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            SmartMess replaces paper registers with a rotating QR meal pass, flexible plans and wallets, live crowd insights, complaints
            that can&apos;t be ignored, and a public ledger of where every rupee goes.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#menu" className={btn.primary}>
              Explore Today&apos;s Menu <ArrowRight className="h-4 w-4" />
            </a>
            <Link href="/login" className={btn.ghost}>
              <Sparkles className="h-4 w-4 text-amber-500" /> Try Demo Accounts
            </Link>
          </div>
          <div className="mt-10 grid max-w-lg grid-cols-3 gap-4">
            <div>
              <p className="text-2xl font-black">{totalMeals.toLocaleString("en-IN")}+</p>
              <p className="text-xs text-muted-foreground">Meals verified by QR</p>
            </div>
            <div>
              <p className="text-2xl font-black">{ratings} ★</p>
              <p className="text-xs text-muted-foreground">Avg verified rating</p>
            </div>
            <div>
              <p className="text-2xl font-black">{fin.wastagePct}%</p>
              <p className="text-xs text-muted-foreground">Food wasted this month</p>
            </div>
          </div>
        </div>
        {/* Hero visual */}
        <div className="relative mx-auto w-full max-w-md">
          {nextDish && (
            <div className="card overflow-hidden">
              <DishArt
                emoji={nextDish.emoji}
                veg={nextDish.veg}
                image={nextDish.image}
                alt={nextDish.name}
                className="h-64 rounded-none [&>span:first-child]:text-8xl"
                priority
              />
              <div className="p-5">
                <p className="eyebrow">
                  {cap(next.slot)} • ★ {avgRating(nextDish.id)}
                </p>
                <p className="mt-1 text-xl font-black">{nextDish.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">{nextDish.description}</p>
                <p className="mt-2 text-xs font-semibold text-muted-foreground">
                  {nextDish.kcal} kcal • {nextDish.protein}g protein
                </p>
              </div>
            </div>
          )}
          <div className="card absolute -left-6 -top-6 hidden w-48 p-3 sm:block">
            <p className="flex items-center gap-2 text-xs font-bold">
              <QrCode className="h-4 w-4 text-emerald-500" /> Pass refreshes in 24s
            </p>
            <div className="mt-2 h-1.5 rounded-full bg-muted">
              <div className="h-full w-4/5 rounded-full bg-amber-400" />
            </div>
          </div>
          <div className="card absolute -bottom-6 -right-4 hidden w-56 p-3 sm:block">
            <p className="flex items-center gap-2 text-xs font-bold">
              <Clock3 className="h-4 w-4 text-amber-500" /> Best time for {next.slot}
            </p>
            <p className="mt-1 text-lg font-black text-emerald-500">
              {fmtHM(crowd.best.from)} – {fmtHM(crowd.best.to)}
            </p>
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
      <p className="mt-2 max-w-2xl text-muted-foreground">
        {d.settings.messName} • four meals a day, ratings from students who actually ate them.
      </p>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {menu.map(
          ({ slot, dish, entry }) =>
            dish && (
              <DishCard
                key={slot}
                dish={dish}
                slot={slot}
                rating={avgRating(dish.id)}
                special={entry?.special}
                time={`${fmtSlotTime(d.settings.slots[slot].start)} – ${fmtSlotTime(d.settings.slots[slot].end)}`}
              />
            ),
        )}
      </div>
    </section>
  );
}

export { Features, HowItWorks, OpenBooks, TimingsFaq, LandingFooter } from "./landing-sections";
