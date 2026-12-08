"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Shown when a page throws: the user gets a way forward instead of a blank screen. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[smartmess] page error", error.digest ?? error.message);
  }, [error]);
  return (
    <main id="main" role="alert" className="grid min-h-[60dvh] place-items-center p-6 text-center">
      <div>
        <p className="eyebrow">Something went wrong</p>
        <h1 className="mt-2 text-2xl font-black tracking-tight">We couldn&apos;t load this page</h1>
        <p className="mt-2 text-sm text-muted-foreground">Your data is safe. Try again, or go back to the home page.</p>
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" onClick={reset} className="rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950">
            Try again
          </button>
          <Link href="/" className="rounded-xl border px-4 py-2.5 text-sm font-bold">
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
