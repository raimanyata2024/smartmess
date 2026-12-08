import Link from "next/link";
import { Logo } from "@/components/logo";
import { RegisterForm } from "./register-form";

export default function RegisterPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-slate-950 px-4 py-10 text-slate-100">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link href="/" aria-label="SmartMess home">
            <Logo className="h-14 w-14" />
          </Link>
          <h1 className="mt-3 text-2xl font-black">
            Create your <span className="text-amber-400">digital mess ID</span>
          </h1>
          <p className="mt-1 text-xs text-slate-400">One account = one rotating QR pass. It can&apos;t be shared or screenshotted.</p>
        </div>
        <RegisterForm />
        <p className="mt-5 text-center text-xs text-slate-400">
          Already registered?{" "}
          <Link href="/login" className="font-bold text-amber-400 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
