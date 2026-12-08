import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser, homeFor } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/client-ui";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const u = await currentUser();
  if (u) redirect(homeFor(u.role));
  return (
    <main className="relative grid min-h-dvh place-items-center bg-slate-950 px-4 py-10 text-slate-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.12),transparent_60%)]" />
      <div className="absolute right-5 top-5">
        <ThemeToggle compact />
      </div>
      <div className="relative w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link href="/" aria-label="SmartMess home">
            <Logo className="h-14 w-14" />
          </Link>
          <h1 className="mt-3 text-2xl font-black">
            Smart<span className="text-emerald-400">Mess</span> Portal
          </h1>
          <p className="mt-1 text-xs text-slate-400">Campus Dining Management & Catering Operations</p>
          <span className="mt-3 rounded-full border border-slate-700 bg-slate-800/60 px-3 py-1 text-[11px] font-semibold">
            🎓 Students • Mess Staff • Warden
          </span>
        </div>
        <LoginForm />
        <p className="mt-5 text-center text-xs text-slate-400">
          New resident student?{" "}
          <Link href="/register" className="font-bold text-amber-400 hover:underline">
            Register here
          </Link>
        </p>
      </div>
    </main>
  );
}
