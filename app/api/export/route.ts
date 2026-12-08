import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";

function csv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === undefined || v === null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n");
}

export async function GET(req: Request) {
  const u = await currentUser();
  if (!u || u.role === "student") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const type = new URL(req.url).searchParams.get("type") ?? "transactions";
  const d = db();
  const name = (id: string) => d.users.find((x) => x.id === id)?.name ?? id;
  let rows: Record<string, unknown>[] = [];
  if (type === "transactions")
    rows = d.txns.map((t) => ({
      at: t.at,
      student: name(t.userId),
      type: t.type,
      wallet_change: t.amount,
      paid: t.paid ?? 0,
      method: t.method ?? "",
      note: t.note,
      scan_id: t.scanId ?? "",
    }));
  else if (type === "scans")
    rows = d.scans.map((s) => ({
      at: s.at,
      date: s.date,
      slot: s.slot,
      student: name(s.userId),
      mode: s.mode,
      charge: s.charge,
      gate: s.gate,
      scanned_by: name(s.scannedBy),
    }));
  else if (type === "expenses") rows = d.expenses.map((e) => ({ date: e.date, category: e.category, amount: e.amount, note: e.note }));
  else if (type === "wastage")
    rows = d.foodRecords.map((f) => ({
      date: f.date,
      slot: f.slot,
      served: f.served,
      prepared_kg: f.preparedKg,
      leftover_kg: f.leftoverKg,
      wastage_pct: ((f.leftoverKg / f.preparedKg) * 100).toFixed(1),
    }));
  else if (type === "audit") rows = d.audit.map((a) => ({ at: a.at, actor: a.actor, action: a.action, detail: a.detail }));
  else return NextResponse.json({ error: "Unknown export" }, { status: 400 });
  return new NextResponse(csv(rows), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="smartmess-${type}.csv"` },
  });
}
