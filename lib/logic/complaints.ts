/** Billing disputes, complaint codes and the 48-hour escalation. */
import { db, mutate } from "../db";
import { id } from "../crypto";
import { hoursSince } from "../time";
import type { DB } from "../types";
import { audit, notify } from "./core";
import { must } from "../utils";

/* ───────────────────────── ⭐ why was I charged / disputes ───────────────────────── */

/** Opens a billing dispute on one of the student's own meal charges (one per charge). */
export function raiseDispute(userId: string, txnId: string, reason: string) {
  return mutate((d) => {
    const t = d.txns.find((x) => x.id === txnId && x.userId === userId);
    if (!t || t.type !== "meal") return { ok: false, message: "Only meal charges can be disputed." };
    if (d.complaints.some((c) => c.scanId === t.scanId && c.category === "billing_dispute"))
      return { ok: false, message: "A dispute for this charge already exists." };
    const scan = d.scans.find((s) => s.id === t.scanId);
    const code = nextComplaintCode(d);
    const now = new Date().toISOString();
    d.complaints.unshift({
      id: id("c_"),
      code,
      userId,
      category: "billing_dispute",
      title: `Dispute: ₹${-t.amount} charge — ${t.note}`,
      body: reason || "I don't think I ate this meal.",
      status: "open",
      createdAt: now,
      updatedAt: now,
      scanId: scan?.id,
      remarks: [],
    });
    notify(
      d,
      "role:admin",
      `Billing dispute ${code}`,
      `${d.users.find((u) => u.id === userId)?.name} disputed a ₹${-t.amount} charge.`,
      "complaint",
    );
    audit(
      d,
      must(
        d.users.find((u) => u.id === userId),
        "user",
      ).name,
      "dispute.raise",
      `${code} on txn ${t.id}`,
    );
    return { ok: true, message: `Dispute ${code} raised. You'll be refunded if it's upheld.` };
  });
}

/** Next complaint code after the highest one so far, e.g. C-142. */
export function nextComplaintCode(d: DB) {
  const max = d.complaints.reduce((m, c) => Math.max(m, Number(c.code.split("-")[1]) || 0), 100);
  return `C-${max + 1}`;
}

/* ───────────────────────── 48h escalation ───────────────────────── */

/** Escalates overdue complaints. Called from every portal layout, so it is throttled to once a minute. */
export function runAutomations(now = Date.now()) {
  const g = globalThis as unknown as { __smartmessAutoAt?: number };
  if (g.__smartmessAutoAt && now - g.__smartmessAutoAt < 60_000) return;
  g.__smartmessAutoAt = now;
  const d = db();
  const hours = d.settings.escalationHours;
  const due = d.complaints.filter((c) => (c.status === "open" || c.status === "in_progress") && hoursSince(c.createdAt) >= hours);
  if (!due.length) return;
  mutate((d) => {
    for (const c of d.complaints) {
      if (!due.some((x) => x.id === c.id)) continue;
      const now = new Date().toISOString();
      c.status = "escalated";
      c.escalatedAt = now;
      c.updatedAt = now;
      c.remarks.push({ by: "System", role: "admin", text: `Not resolved within ${hours} hours — escalated to the warden.`, at: now });
      notify(d, "role:warden", `Complaint ${c.code} escalated`, `'${c.title}' was not resolved within ${hours} hours.`, "complaint");
      notify(d, c.userId, `Complaint ${c.code} escalated`, "Your complaint has been forwarded to the hostel warden.", "complaint");
      audit(d, "System", "complaint.escalate", `${c.code} escalated to warden after ${hours}h`);
    }
  });
}
