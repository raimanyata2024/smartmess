import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { hasActivePlan, studentStats } from "@/lib/logic";
import { localTime, prettyDate, prettyDateTime, dateKey } from "@/lib/time";
import { Badge, Card, CardHeader, PageHeader, StatCard } from "@/components/ui";
import { PlanButtons, TopUpButton, WhyCharged } from "@/components/student";
import { cap, cn, inr } from "@/lib/utils";

const TYPE_LABEL = {
  topup: ["Top-up", "green"],
  meal: ["Meal charge", "red"],
  rebate: ["Cancel rebate", "violet"],
  subscription: ["Subscription", "blue"],
  dispute_refund: ["Dispute refund", "green"],
  guest_meal: ["Guest meal", "red"],
  guest_refund: ["Guest refund", "green"],
} as const;

export default async function Payments() {
  const u = await requireUser(["student"]);
  const d = db();
  const s = studentStats(u);
  const subscribed = hasActivePlan(u);
  const txns = d.txns
    .filter((t) => t.userId === u.id)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 60);
  const mealsCharged = d.txns.filter((t) => t.userId === u.id && t.type === "meal").length;
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Dining wallet & transactions"
        title="Payments & Plan"
        subtitle="Choose a monthly plan or pay only for what you eat. Every charge is linked to the exact moment your pass was scanned."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Current balance" value={inr(u.wallet)} tone="green" sub="Available dining credit" />
        <StatCard label="Spent this month" value={inr(s.spent)} sub="Pay-per-meal charges" />
        <StatCard
          label="Avg cost / meal"
          value={mealsCharged ? inr(s.spent / Math.max(1, s.mealsThisMonth)) : "—"}
          tone="violet"
          sub={subscribed ? "Covered by monthly plan" : "Wallet charges ÷ meals"}
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="relative overflow-hidden border-slate-800 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white">
          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">Hostel dining balance</p>
          <p className="mt-1 text-xs text-slate-400">ID: {u.rollNo}</p>
          <p className="mt-4 text-5xl font-black">{inr(u.wallet)}</p>
          <p className="mt-2 text-sm text-slate-300">
            Mess: {d.settings.messName} • <span className="text-emerald-400">● Active</span>
          </p>
          <div className="mt-5">
            <TopUpButton />
          </div>
        </Card>
        <Card className="p-6">
          <p className="eyebrow">Your payment model</p>
          <h2 className="mt-1 text-2xl font-black">{subscribed ? "Monthly plan" : "Pay per meal"}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {subscribed
              ? `All meals are covered until ${u.planValidUntil}. Cancel any meal before its cutoff and get a rebate (breakfast ₹${d.settings.skipRebate.breakfast}, lunch ₹${d.settings.skipRebate.lunch}, snacks ₹${d.settings.skipRebate.snacks}, dinner ₹${d.settings.skipRebate.dinner}).`
              : `Each meal is charged from your wallet only when your pass is scanned: breakfast ₹${d.settings.mealPrices.breakfast}, lunch ₹${d.settings.mealPrices.lunch}, snacks ₹${d.settings.mealPrices.snacks}, dinner ₹${d.settings.mealPrices.dinner}.`}
          </p>
          <div className="mt-4">
            <PlanButtons plan={subscribed ? "monthly" : "payg"} price={d.settings.monthlyPlanPrice} />
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader
          title="Transaction history"
          subtitle="Click “Why was I charged?” on any meal charge to see the scan record or dispute it"
          right={<Badge>INR (₹)</Badge>}
        />
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-y bg-muted/40">
              <tr>
                <th className="table-head">Transaction</th>
                <th className="table-head">Type</th>
                <th className="table-head">Amount</th>
                <th className="table-head">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {txns.map((t) => (
                <TxnRow key={t.id} t={t} d={d} />
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

type DB = ReturnType<typeof db>;

/** Meal charges link back to the gate scan that caused them, with a "Why was I charged?" explainer and dispute status. */
function MealChargeDetails({ t, d }: { t: DB["txns"][number]; d: DB }) {
  const scan = t.scanId ? d.scans.find((x) => x.id === t.scanId) : undefined;
  if (t.type !== "meal" || !scan) return null;
  const dishId = d.menu.find((m) => m.date === scan.date && m.slot === scan.slot)?.dishId;
  const dish = d.dishes.find((x) => x.id === dishId);
  const dispute = d.complaints.find((c) => c.scanId === scan.id && c.category === "billing_dispute");
  const scannedBy = d.users.find((x) => x.id === scan.scannedBy)?.name ?? scan.scannedBy;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <WhyCharged
        txnId={t.id}
        note={t.note}
        amount={t.amount}
        scanTime={`${localTime(scan.at)}, ${prettyDate(dateKey(new Date(scan.at)))}`}
        gate={scan.gate}
        scannedBy={scannedBy}
        dish={dish?.name ?? "—"}
        slot={cap(scan.slot)}
        date={prettyDate(scan.date)}
        disputed={dispute?.code ?? null}
      />
      {dispute && (
        <Badge tone={dispute.refunded ? "green" : "amber"}>
          {dispute.code} {dispute.refunded ? "refunded" : dispute.status.replace("_", " ")}
        </Badge>
      )}
    </div>
  );
}

function TxnRow({ t, d }: { t: DB["txns"][number]; d: DB }) {
  const [label, tone] = TYPE_LABEL[t.type];
  const shown = t.type === "subscription" ? -(t.paid ?? 0) : t.amount;
  return (
    <tr>
      <td className="table-cell">
        <p className="font-semibold">{t.note}</p>
        <p className="text-[11px] text-muted-foreground">
          {prettyDateTime(t.at)}
          {t.method ? ` • ${t.method}` : ""}
        </p>
      </td>
      <td className="table-cell">
        <Badge tone={tone}>{label}</Badge>
      </td>
      <td className={cn("table-cell font-black", shown >= 0 ? "text-emerald-500" : "text-rose-500")}>
        {shown >= 0 ? "+" : "−"}₹{Math.abs(shown)}
        {t.type === "subscription" && <span className="block text-[10px] font-semibold text-muted-foreground">paid online</span>}
      </td>
      <td className="table-cell">
        <MealChargeDetails t={t} d={d} />
      </td>
    </tr>
  );
}
