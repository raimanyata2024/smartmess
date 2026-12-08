"use client";
/** Counter scanner for staff: camera or pasted token in, ALLOW / DENY with the reason out. */
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CameraOff, CheckCircle2, XCircle, ScanLine } from "lucide-react";
import { toast } from "sonner";
import { btn } from "./ui";
import { cn } from "@/lib/utils";
import { scanAction } from "@/app/actions";
import type { Slot } from "@/lib/types";

type ScanRes = Awaited<ReturnType<typeof scanAction>>;
type QrReader = { stop: () => Promise<void>; clear: () => void };

/** Runs the camera QR reader while `on` is true and calls `onCode` for every code it reads. */
function useQrCamera(on: boolean, onCode: (text: string) => void, onFail: () => void) {
  const handler = useRef(onCode);
  const fail = useRef(onFail);
  useEffect(() => {
    handler.current = onCode;
    fail.current = onFail;
  });
  useEffect(() => {
    if (!on) return;
    let cancelled = false;
    let reader: QrReader | null = null;
    (async () => {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (cancelled) return;
      const s = new Html5Qrcode("qr-reader");
      reader = s as unknown as QrReader;
      try {
        await s.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: 240 },
          (text) => handler.current(text),
          () => {},
        );
      } catch (e) {
        toast.error("Camera unavailable: " + (e as Error).message);
        fail.current();
      }
    })();
    return () => {
      cancelled = true;
      reader
        ?.stop()
        .then(() => reader?.clear())
        .catch(() => {});
    };
  }, [on]);
}

/** Gate scanner: reads a QR from the camera or a pasted token and shows the result. */
export function Scanner({ slots, defaultSlot }: { slots: Slot[]; defaultSlot: Slot | null }) {
  const [token, setToken] = useState("");
  const [gate, setGate] = useState("Gate 1");
  const [slot, setSlot] = useState<string>(defaultSlot ?? "");
  const [result, setResult] = useState<ScanRes | null>(null);
  const [camOn, setCamOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const lastRef = useRef<{ t: string; at: number }>({ t: "", at: 0 });

  const submit = useCallback(
    async (t: string) => {
      if (!t.trim() || busy) return;
      // ignore the same code being read repeatedly by the camera
      if (lastRef.current.t === t && Date.now() - lastRef.current.at < 4000) return;
      lastRef.current = { t, at: Date.now() };
      setBusy(true);
      const r = await scanAction(t.trim(), gate, (slot || undefined) as Slot | undefined);
      setBusy(false);
      setResult(r);
      if (r.ok) toast.success(`${r.student?.name} — enjoy your ${r.slot}!`);
      else toast.error(r.reason);
      setToken("");
    },
    [busy, gate, slot],
  );

  useQrCamera(camOn, submit, () => setCamOn(false));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-5">
        <div className="flex flex-wrap items-center gap-2">
          <select value={gate} onChange={(e) => setGate(e.target.value)} className="input !w-auto" aria-label="Gate">
            <option>Gate 1</option>
            <option>Gate 2</option>
          </select>
          <select value={slot} onChange={(e) => setSlot(e.target.value)} className="input !w-auto" aria-label="Meal">
            <option value="">Auto-detect meal</option>
            {slots.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button onClick={() => setCamOn((v) => !v)} className={cn(camOn ? btn.danger : btn.green, "ml-auto")}>
            {camOn ? (
              <>
                <CameraOff className="h-4 w-4" /> Stop camera
              </>
            ) : (
              <>
                <Camera className="h-4 w-4" /> Start camera
              </>
            )}
          </button>
        </div>
        <div className={cn("mt-4 overflow-hidden rounded-2xl border bg-slate-950", !camOn && "hidden")}>
          <div id="qr-reader" className="w-full" />
        </div>
        {!camOn && (
          <div className="mt-4 grid aspect-video place-items-center rounded-2xl border border-dashed bg-muted/30 text-center text-sm text-muted-foreground">
            <div>
              <ScanLine className="mx-auto mb-2 h-10 w-10 text-amber-500" />
              Start the camera and point it at a student&apos;s live pass
              <br />
              or paste the token below (demo).
            </div>
          </div>
        )}
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            lastRef.current = { t: "", at: 0 };
            submit(token);
          }}
        >
          <input
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="SM1.… or SMG.… (paste a student or guest token)"
            aria-label="Pass token"
            className="input font-mono text-xs"
          />
          <button disabled={busy} className={btn.primary}>
            Verify
          </button>
        </form>
      </div>
      <ScanResultCard result={result} />
    </div>
  );
}

/** One-line explanation of a scan result: the charge, the plan, a guest note or the reason it was refused. */
export function scanDetail(r: ScanRes): string {
  if (!r.ok) return r.reason ?? "";
  if (r.note) return r.note;
  return r.charge ? `₹${r.charge} charged from wallet • balance ₹${r.student?.wallet}` : `Covered by monthly plan • ${r.slot}`;
}

/** Big green ALLOW / red DENY panel, readable from across the counter. */
export function ScanResultCard({ result }: { result: ScanRes | null }) {
  return (
    <div
      aria-live="polite"
      className={cn(
        "card grid min-h-[320px] place-items-center p-6 text-center transition",
        result?.ok && "border-emerald-500 bg-emerald-500/10",
        result && !result.ok && "border-rose-500 bg-rose-500/10",
      )}
    >
      {!result ? (
        <p className="text-sm text-muted-foreground">Scan result appears here.</p>
      ) : (
        <div>
          {result.ok ? (
            <CheckCircle2 className="mx-auto h-20 w-20 text-emerald-500" aria-hidden="true" />
          ) : (
            <XCircle className="mx-auto h-20 w-20 text-rose-500" aria-hidden="true" />
          )}
          <p
            className={cn(
              "mt-3 text-3xl font-black",
              result.ok ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400",
            )}
          >
            {result.ok ? "ALLOW" : "DENY"}
          </p>
          {result.student && (
            <>
              <p className="mt-3 text-xl font-black">{result.student.name}</p>
              <p className="text-sm text-muted-foreground">
                {result.student.rollNo} • {result.student.hostel} • Room {result.student.room}
              </p>
            </>
          )}
          <p className="mt-3 text-sm font-semibold">{scanDetail(result)}</p>
        </div>
      )}
    </div>
  );
}
