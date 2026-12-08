"use client";

import { useEffect, useId, useRef, useTransition, type ReactNode } from "react";
import { X, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/** Accessible dialog: labelled by its title, takes focus on open, returns it on close, closes on Esc. */
export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  const titleId = useId();
  const box = useRef<HTMLDivElement>(null);
  // move keyboard focus into the dialog when it opens, and back to the trigger when it closes
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>("input, textarea, select, button:not([aria-label='Close'])")?.focus();
    return () => before?.focus?.();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 p-4 backdrop-blur-sm animate-in fade-in"
      onMouseDown={onClose}
    >
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn("card max-h-[90dvh] w-full overflow-y-auto p-6 animate-in zoom-in-95", wide ? "max-w-2xl" : "max-w-md")}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-lg font-black tracking-tight">
            {title}
          </h2>
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-lg hover:bg-muted">
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Runs a server action that returns {ok, message} and shows a toast. */
export function useAction() {
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; message: string } | void>, after?: (ok: boolean) => void) =>
    start(async () => {
      const r = await fn();
      if (r) {
        if (r.ok) toast.success(r.message);
        else toast.error(r.message);
        after?.(r.ok);
      } else after?.(true);
    });
  return { pending, run };
}

/** Switches between light and dark themes. */
export function ThemeToggle({ compact }: { compact?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme !== "light";
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className={cn(
        "inline-flex items-center gap-2 rounded-xl border border-slate-700/60 px-3 py-2 text-xs font-semibold",
        compact ? "h-10 w-10 justify-center px-0" : "",
      )}
    >
      <span suppressHydrationWarning>{dark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}</span>
      {!compact && <span suppressHydrationWarning>{dark ? "Light" : "Dark"}</span>}
    </button>
  );
}

/** Five stars showing a rating; each star is a labelled button when onChange is given. */
export function Stars({ value, onChange, size = 18 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          disabled={!onChange}
          onClick={() => onChange?.(i)}
          aria-label={`${i} star${i > 1 ? "s" : ""}`}
          className={cn("leading-none transition", onChange && "hover:scale-110")}
          style={{ fontSize: size }}
        >
          <span className={i <= value ? "text-amber-400" : "text-slate-400/40"}>★</span>
        </button>
      ))}
    </div>
  );
}
