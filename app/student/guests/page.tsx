import QRCode from "qrcode";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { cutoffPassed, guestPassesOf, guestToken, MAX_GUESTS_PER_MEAL } from "@/lib/logic";
import { addDays, fmtSlotTime, prettyDate, today } from "@/lib/time";
import { Badge, Card, CardHeader, Empty, PageHeader } from "@/components/ui";
import { CancelGuestButton, GuestForm } from "@/components/guests";
import { cap } from "@/lib/utils";
import { SLOTS } from "@/lib/types";

const TONE = { booked: "blue", used: "green", cancelled: "slate" } as const;

export default async function GuestMeals() {
  const u = await requireUser(["student"]);
  const d = db();
  const t = today();
  const days = Array.from({ length: 8 }, (_, i) => addDays(t, i)).map((date, i) => ({
    date,
    label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : prettyDate(date),
  }));
  const passes = guestPassesOf(u.id);
  // first meal today that can still be booked, else breakfast tomorrow
  const openToday = SLOTS.find((s) => !cutoffPassed(t, s));
  const upcoming = passes.filter((p) => p.status === "booked" && p.date >= t);
  const past = passes
    .filter((p) => !upcoming.includes(p))
    .reverse()
    .slice(0, 10);
  const qrs = await Promise.all(
    upcoming.map((p) => QRCode.toDataURL(guestToken(p), { margin: 1, width: 220, color: { dark: "#0f172a", light: "#ffffff" } })),
  );
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Visitors"
        title="Guest Meals"
        subtitle={`Parents or friends visiting? Book their meal before the cutoff so the kitchen cooks for them. You pay the standard price from your wallet; up to ${MAX_GUESTS_PER_MEAL} guests per meal; cancel before the cutoff for a full refund.`}
      />
      <Card className="p-5">
        <h2 className="mb-3 font-bold">Book a guest meal</h2>
        <GuestForm days={openToday ? days : days.slice(1)} prices={d.settings.mealPrices} defaultSlot={openToday ?? "breakfast"} />
        <p className="mt-3 text-xs text-muted-foreground">
          Wallet balance: ₹{u.wallet}. Booking closes at each meal&apos;s cutoff (
          {Object.entries(d.settings.slots)
            .map(([s, c]) => `${s} ${fmtSlotTime(c.cutoff)}`)
            .join(", ")}
          ).
        </p>
      </Card>
      <Card>
        <CardHeader
          title="Upcoming guest passes"
          subtitle="Send the QR to your guest (screenshot is fine). It works once, for that meal only."
        />
        {upcoming.length ? (
          <div className="grid gap-4 p-5 pt-1 sm:grid-cols-2 xl:grid-cols-3">
            {upcoming.map((p, i) => (
              <div key={p.id} className="flex flex-col gap-4 rounded-2xl border p-4 min-[420px]:flex-row">
                {/* eslint-disable-next-line @next/next/no-img-element -- data URL QR generated on the server */}
                <img
                  src={qrs[i]}
                  alt={`Guest pass QR for ${p.guestName}`}
                  width={110}
                  height={110}
                  className="h-[110px] w-[110px] rounded-lg bg-white p-1"
                />
                <div className="min-w-0">
                  <p className="truncate font-bold">{p.guestName}</p>
                  <p className="text-sm">
                    {cap(p.slot)} · {p.date === t ? "Today" : prettyDate(p.date)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Paid ₹{p.price} · serving from {fmtSlotTime(d.settings.slots[p.slot].start)}
                  </p>
                  <div className="mt-2">
                    {cutoffPassed(p.date, p.slot) ? (
                      <Badge tone="amber">Cutoff passed</Badge>
                    ) : (
                      <CancelGuestButton id={p.id} name={p.guestName} />
                    )}
                  </div>
                  <details className="mt-2 text-xs text-muted-foreground">
                    <summary className="cursor-pointer font-semibold">Demo: token for the scanner</summary>
                    <code className="mt-1 block break-all rounded-lg bg-muted px-2 py-1.5 font-mono text-[10px]">{guestToken(p)}</code>
                  </details>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-5 pt-1">
            <Empty>No guests booked. Your bookings will show here with their QR codes.</Empty>
          </div>
        )}
      </Card>
      {past.length > 0 && (
        <Card>
          <CardHeader title="Past guest passes" />
          <ul className="divide-y px-5 pb-3 text-sm">
            {past.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                <span>
                  <b>{p.guestName}</b> · {cap(p.slot)}, {prettyDate(p.date)}
                </span>
                <Badge tone={TONE[p.status]}>{p.status === "booked" ? "not used" : p.status}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
