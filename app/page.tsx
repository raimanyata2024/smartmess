import { db } from "@/lib/db";
import { crowdProfile, currentOrNextSlot, finance, menuFor } from "@/lib/logic";
import { today } from "@/lib/time";
import {
  Features,
  Hero,
  HowItWorks,
  LandingFooter,
  LandingNav,
  OpenBooks,
  TimingsFaq,
  TodayMenu,
  type LandingData,
} from "@/components/landing";

export const dynamic = "force-dynamic";

/** Public landing page: live menu, crowd window and mess accounts, readable without an account. */
export default async function Landing() {
  const d = db();
  const next = currentOrNextSlot();
  const data: LandingData = {
    d,
    menu: menuFor(today()),
    next,
    nextDish: menuFor(next.date).find((m) => m.slot === next.slot)?.dish,
    fin: finance(),
    crowd: crowdProfile(next.slot),
    totalMeals: d.scans.length,
    ratings: d.ratings.length ? (d.ratings.reduce((s, r) => s + r.stars, 0) / d.ratings.length).toFixed(1) : "4.5",
  };
  return (
    <div className="min-h-dvh bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-amber-400 focus:px-4 focus:py-2 focus:font-bold focus:text-slate-950"
      >
        Skip to content
      </a>
      <LandingNav />
      <main id="main">
        <Hero {...data} />
        <TodayMenu d={d} menu={data.menu} />
        <Features />
        <HowItWorks />
        <OpenBooks fin={data.fin} />
        <TimingsFaq d={d} />
      </main>
      <LandingFooter d={d} />
    </div>
  );
}
