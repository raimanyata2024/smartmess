/** Lower sections of the landing page: features, how it works, open accounts, timings/FAQ and footer. */
import Link from "next/link";
import {
  ArrowRight,
  QrCode,
  Receipt,
  Clock3,
  CalendarX2,
  ShoppingCart,
  ShieldAlert,
  Landmark,
  Wallet,
  BarChart3,
  Package,
  MessageSquareWarning,
} from "lucide-react";
import { fmtSlotTime, today } from "@/lib/time";
import { Logo } from "@/components/logo";
import { btn } from "@/components/ui";
import { SLOTS } from "@/lib/types";
import { cap, cn, inr } from "@/lib/utils";
import type { LandingData } from "./landing";

const STANDOUT = [
  {
    icon: QrCode,
    t: "Moving QR pass",
    b: "Your pass changes every 30 seconds and is signed for you alone. A screenshot shared on WhatsApp stops working within a minute.",
    star: true,
  },
  {
    icon: Receipt,
    t: "“Why was I charged?”",
    b: "Every wallet deduction shows the exact scan time, gate, meal and dish — with a one-click dispute that refunds you if upheld.",
    star: true,
  },
  {
    icon: Clock3,
    t: "Best time to go",
    b: "Crowd levels for every 10 minutes, learned from real scans. Walk in during the green window and skip the queue.",
    star: true,
  },
  {
    icon: CalendarX2,
    t: "Cancel & get money back",
    b: "Skip a meal before its cutoff and monthly subscribers get a rebate in their wallet. Fewer plates cooked, less waste.",
  },
  {
    icon: ShoppingCart,
    t: "Forecast → shopping list",
    b: "Tomorrow's headcount forecast is multiplied by each recipe to produce exactly what the kitchen needs to buy.",
  },
  {
    icon: ShieldAlert,
    t: "48-hour escalation",
    b: "Complaints not resolved in 48 hours go to the warden automatically, with a visible countdown on every ticket.",
  },
  {
    icon: Landmark,
    t: "Open-books board",
    b: "Monthly income, expenses and food wastage are shown to every student. No more guessing where the fees go.",
  },
];

const CORE = [
  {
    icon: Wallet,
    t: "Monthly plan or pay-per-meal",
    b: "Students pick a subscription or a prepaid wallet. Top up via UPI, card or net banking.",
  },
  {
    icon: BarChart3,
    t: "Usage analytics",
    b: "Personal meal history and attendance for students; daily turnout and peak-hour charts for managers.",
  },
  {
    icon: MessageSquareWarning,
    t: "Complaints & ratings",
    b: "Ticketed complaints with remarks and SLA, plus verified 1–5★ ratings for meals you actually ate.",
  },
  {
    icon: Package,
    t: "Inventory & wastage",
    b: "Stock levels with low-stock alerts, purchases booked as expenses, and per-meal wastage logs.",
  },
];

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
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-400/15 text-amber-500">
                  <Icon className="h-5 w-5" />
                </span>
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
            <span className="grid h-10 w-10 place-items-center rounded-full bg-slate-900 text-lg font-black text-amber-400 dark:bg-slate-800">
              {n}
            </span>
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
          <p className="mt-3 text-slate-300">
            Income, expenses and wastage are computed live from the ledger — every scan, top-up, rebate, purchase and salary — and shown to
            all residents.
          </p>
          <Link href="/login" className={cn(btn.primary, "mt-6")}>
            See the full board <ArrowRight className="h-4 w-4" />
          </Link>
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
                <div>
                  <p className="font-bold">{cap(s)}</p>
                  <p className="text-xs text-muted-foreground">
                    Cancel by {fmtSlotTime(c.cutoff)} • ₹{d.settings.mealPrices[s]} per meal
                  </p>
                </div>
                <p className="text-sm font-semibold">
                  {fmtSlotTime(c.start)} – {fmtSlotTime(c.end)}
                </p>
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
            [
              "Can a friend use a screenshot of my pass?",
              "No. The code changes every 30 seconds and the scanner rejects anything older than one window. Each meal can also be scanned only once.",
            ],
            [
              "What if I'm charged for a meal I didn't eat?",
              "Open Payments, click “Why was I charged?” to see the scan time and gate, then dispute it in one click. Upheld disputes are refunded to your wallet.",
            ],
            [
              "How do refunds for skipped meals work?",
              "On the monthly plan, cancelling a meal before its cutoff credits a rebate to your wallet. On pay-per-meal you're simply not charged.",
            ],
            [
              "What happens if my complaint is ignored?",
              "Every ticket has a 48-hour timer. If it isn't resolved, it's escalated to the hostel warden automatically.",
            ],
            [
              "I lost my phone — can someone use my pass?",
              "Log in anywhere and press “Reset my pass”. All other devices showing your code stop working instantly.",
            ],
          ].map(([q, a]) => (
            <details key={q} className="card group p-4">
              <summary className="cursor-pointer list-none font-bold">
                {q}
                <span className="float-right text-amber-500 transition group-open:rotate-45">+</span>
              </summary>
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
        <span className="flex items-center gap-2">
          <Logo className="h-8 w-8" /> SmartMess — Smart & Transparent Campus Mess Management
        </span>
        <span>
          {d.settings.messName} • {today()}
        </span>
      </div>
    </footer>
  );
}
