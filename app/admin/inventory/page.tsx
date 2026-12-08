import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { prettyDateTime } from "@/lib/time";
import { Badge, Card, CardHeader, PageHeader, StatCard, Progress } from "@/components/ui";
import { AddItemButton, StockButton } from "@/components/admin";
import { inr, cap } from "@/lib/utils";

export default async function Inventory() {
  await requireUser(["admin"]);
  const d = db();
  const low = d.inventory.filter((i) => i.qty < i.minQty);
  const value = d.inventory.reduce((s, i) => s + i.qty * i.costPerUnit, 0);
  const wasted = d.stockMoves
    .filter((m) => m.reason === "wasted")
    .reduce((s, m) => s + Math.abs(m.delta) * (d.inventory.find((i) => i.id === m.itemId)?.costPerUnit ?? 0), 0);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Stock & procurement"
        title="Inventory"
        subtitle="Live stock levels with minimum-stock alerts. Purchases are automatically booked as expenses."
        right={<AddItemButton />}
      />
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Items tracked" value={d.inventory.length} />
        <StatCard
          label="Below minimum"
          value={low.length}
          tone="red"
          sub={low
            .map((i) => i.name)
            .slice(0, 3)
            .join(", ")}
        />
        <StatCard label="Stock value" value={inr(value)} tone="green" />
        <StatCard label="Spoiled / wasted stock" value={inr(wasted)} tone="amber" sub="Logged as 'wasted'" />
      </div>
      {low.length > 0 && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm">
          <b className="text-rose-500">⚠ Low stock alert:</b> {low.map((i) => `${i.name} (${i.qty}/${i.minQty} ${i.unit})`).join(" • ")}
        </div>
      )}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b bg-muted/40">
              <tr>
                <th className="table-head">Item</th>
                <th className="table-head">Category</th>
                <th className="table-head">Level</th>
                <th className="table-head">In stock</th>
                <th className="table-head">Min</th>
                <th className="table-head">₹ / unit</th>
                <th className="table-head">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {d.inventory.map((i) => {
                const pct = (i.qty / (i.minQty * 2)) * 100;
                return (
                  <tr key={i.id}>
                    <td className="table-cell font-semibold">
                      {i.name} {i.qty < i.minQty && <Badge tone="red">Low</Badge>}
                    </td>
                    <td className="table-cell text-muted-foreground">{i.category}</td>
                    <td className="table-cell w-40">
                      <Progress value={pct} tone={i.qty < i.minQty ? "red" : "green"} />
                    </td>
                    <td className="table-cell font-bold">
                      {i.qty} {i.unit}
                    </td>
                    <td className="table-cell">
                      {i.minQty} {i.unit}
                    </td>
                    <td className="table-cell">₹{i.costPerUnit}</td>
                    <td className="table-cell">
                      <StockButton itemId={i.id} name={i.name} unit={i.unit} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <Card>
        <CardHeader title="Recent stock movements" />
        <table className="w-full">
          <thead className="border-y bg-muted/40">
            <tr>
              <th className="table-head">When</th>
              <th className="table-head">Item</th>
              <th className="table-head">Change</th>
              <th className="table-head">Reason</th>
              <th className="table-head">Cost</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {[...d.stockMoves]
              .sort((a, b) => b.at.localeCompare(a.at))
              .slice(0, 15)
              .map((m) => {
                const it = d.inventory.find((i) => i.id === m.itemId);
                return (
                  <tr key={m.id}>
                    <td className="table-cell text-xs">{prettyDateTime(m.at)}</td>
                    <td className="table-cell">{it?.name}</td>
                    <td className={`table-cell font-bold ${m.delta > 0 ? "text-emerald-500" : "text-rose-500"}`}>
                      {m.delta > 0 ? "+" : ""}
                      {m.delta} {it?.unit}
                    </td>
                    <td className="table-cell">
                      <Badge tone={m.reason === "wasted" ? "red" : m.reason === "purchase" ? "green" : "slate"}>{cap(m.reason)}</Badge>
                    </td>
                    <td className="table-cell">{m.cost ? inr(m.cost) : "—"}</td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
