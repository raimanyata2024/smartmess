import { ShieldCheck, Timer, Ban, Fingerprint } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { currentOrNextSlot, hasActivePlan, isOptedOut } from "@/lib/logic";
import { fmtSlotTime, localTime, today } from "@/lib/time";
import { Card, PageHeader } from "@/components/ui";
import { MovingQR } from "@/components/student";
import { cap } from "@/lib/utils";

export default async function PassPage() {
  const u = await requireUser(["student"]);
  const d = db();
  const next = currentOrNextSlot();
  const cfg = d.settings.slots[next.slot];
  const scanned = d.scans.find((s) => s.userId === u.id && s.date === today() && s.slot === next.slot);
  const skipped = isOptedOut(u.id, next.date, next.slot);
  const status = scanned
    ? `✅ ${cap(next.slot)} already served at ${localTime(scanned.at)}`
    : skipped
      ? `⛔ You cancelled ${next.slot} — pass won't work for it`
      : `${cap(next.slot)} ${next.serving ? "serving now" : `opens ${fmtSlotTime(cfg.start)}`} • ${hasActivePlan(u) ? "covered by plan" : `₹${d.settings.mealPrices[next.slot]} from wallet`}`;
  return (
    <div>
      <PageHeader
        eyebrow="Digital identity"
        title="Your Moving QR Meal Pass"
        subtitle={`The code changes every ${d.settings.qrWindowSeconds} seconds and is signed for you only — a shared screenshot stops working within a minute.`}
      />
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,420px)_1fr]">
        <MovingQR
          name={u.name}
          rollNo={u.rollNo ?? ""}
          hostel={u.hostel ?? ""}
          room={u.room ?? ""}
          plan={u.plan}
          wallet={u.wallet}
          todayStatus={status}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            {
              icon: Timer,
              t: `Rotates every ${d.settings.qrWindowSeconds}s`,
              b: "Each code carries a time window. The scanner rejects anything older than one window.",
            },
            {
              icon: Fingerprint,
              t: "Signed for you",
              b: "HMAC signature uses a secret unique to your account, so codes can't be forged or edited.",
            },
            { icon: Ban, t: "One meal, one scan", b: "A second scan for the same meal is blocked as a duplicate and logged for audit." },
            {
              icon: ShieldCheck,
              t: "Lost your phone?",
              b: "Reset your pass — every other device showing your code becomes invalid instantly.",
            },
          ].map(({ icon: Icon, t, b }) => (
            <Card key={t} className="p-5">
              <Icon className="h-6 w-6 text-amber-500" />
              <h2 className="mt-3 font-bold">{t}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{b}</p>
            </Card>
          ))}
          <Card className="p-5 sm:col-span-2">
            <h2 className="font-bold">How it works at the counter</h2>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
              <li>Open this page and show the live code (the moving green line proves it&apos;s live).</li>
              <li>Staff scan it — your plan or wallet balance is checked in under a second.</li>
              <li>Pay-per-meal: the meal price is deducted and appears in Payments with the exact scan time.</li>
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}
