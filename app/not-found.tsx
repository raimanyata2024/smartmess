import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <p className="eyebrow">404</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight">Page not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
        <Link href="/" className="mt-6 inline-flex rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950">
          Back to SmartMess
        </Link>
      </div>
    </main>
  );
}
