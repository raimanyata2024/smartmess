import { cn } from "@/lib/utils";

/** SmartMess logo mark. */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-emerald-400/40 bg-gradient-to-br from-emerald-500/20 to-amber-400/20",
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path className="text-emerald-400" d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z" />
        <path className="text-amber-400" d="M10 7v3.5a1 1 0 0 0 2 0V7M11 10.5V13M14.5 7c-.8 0-1.5 1-1.5 2.5S13.7 11 14.5 11V13" />
      </svg>
    </span>
  );
}
