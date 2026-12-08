import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { DishPhoto } from "./dish-photo";

/** Bordered surface for grouping content. */
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("card", className)}>{children}</div>;
}

/** Card title (an h2), optional subtitle and right-hand action. */
export function CardHeader({ title, subtitle, right }: { title: ReactNode; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
      <div>
        <h2 className="text-base font-bold tracking-tight">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

const tones = {
  amber: "bg-amber-400/15 text-amber-800 dark:text-amber-300 border-amber-400/30",
  green: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30",
  red: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  blue: "bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/30",
  violet: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30",
  slate: "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30",
};
export type Tone = keyof typeof tones;

/** Small coloured label for status, priority or category. */
export function Badge({ tone = "slate", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Page title (the page's h1) with eyebrow, subtitle and actions. */
export function PageHeader({
  eyebrow,
  title,
  subtitle,
  right,
}: {
  eyebrow: string;
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <p className="eyebrow flex items-center gap-1.5">✦ {eyebrow}</p>
        <h1 className="mt-1.5 text-3xl font-black tracking-tight sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

/** Headline number with a label, icon and optional detail. */
export function StatCard({
  label,
  value,
  sub,
  icon,
  tone = "amber",
  children,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
  children?: ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
        {icon && <span className={cn("grid h-9 w-9 place-items-center rounded-xl border", tones[tone])}>{icon}</span>}
      </div>
      <div className="mt-2 text-3xl font-black tracking-tight">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
      {children}
    </Card>
  );
}

/** Horizontal progress bar. */
export function Progress({ value, tone = "amber" }: { value: number; tone?: "amber" | "green" | "red" }) {
  const c = tone === "green" ? "bg-emerald-500" : tone === "red" ? "bg-rose-500" : "bg-amber-400";
  return (
    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
      <div className={cn("h-full rounded-full", c)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

/** Placeholder shown when a list has nothing in it. */
export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{children}</div>;
}

/** Button class names shared across the app. */
export const btn = {
  primary:
    "inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50",
  dark: "inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50",
  ghost:
    "inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:bg-muted disabled:opacity-50",
  green:
    "inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-600 disabled:opacity-50",
  danger:
    "inline-flex items-center justify-center gap-2 rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-rose-600 disabled:opacity-50",
  sm: "!px-3 !py-1.5 !text-xs",
};

/** Dish photo with an emoji fallback when there is no image. */
export function DishArt({
  emoji,
  veg,
  image,
  alt,
  className,
  priority,
}: {
  emoji: string;
  veg: boolean;
  image?: string;
  alt?: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative grid place-items-center overflow-hidden rounded-xl",
        veg
          ? "bg-gradient-to-br from-emerald-500/25 via-amber-300/20 to-amber-500/30"
          : "bg-gradient-to-br from-rose-500/25 via-orange-400/20 to-amber-500/30",
        className,
      )}
    >
      {image ? <DishPhoto src={image} alt={alt ?? ""} priority={priority} /> : <span className="text-5xl drop-shadow-lg">{emoji}</span>}
      <span
        className={cn(
          "absolute left-2 top-2 grid h-4 w-4 place-items-center rounded-sm border-2 bg-white",
          veg ? "border-emerald-600" : "border-rose-600",
        )}
      >
        <span className={cn("h-1.5 w-1.5 rounded-full", veg ? "bg-emerald-600" : "bg-rose-600")} />
      </span>
    </div>
  );
}
