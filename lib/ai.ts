/**
 * Minimal Google Gemini client (REST, no SDK). Server-only: the key never reaches the browser.
 *
 * Every caller has a rule-based fallback, so the app behaves the same — just less fluently —
 * when GEMINI_API_KEY is missing, the quota is exhausted, or the call is slow.
 */
const API = "https://generativelanguage.googleapis.com/v1beta/models";

/** True when a Gemini API key is configured. */
export const aiEnabled = () => Boolean(process.env.GEMINI_API_KEY);
/** The main Gemini model, overridable with GEMINI_MODEL. */
export const aiModel = () => process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
/** Second model, tried when the main one is overloaded or too slow (peak-hour 503s are common). */
export const aiBackupModel = () => process.env.GEMINI_BACKUP_MODEL || "gemini-flash-latest";
const RETRYABLE = new Set([429, 500, 502, 503, 504]);
const PER_ATTEMPT_MS = 7000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface GeminiOptions {
  /** instructions the model must follow regardless of what the user text says */
  system: string;
  /** OpenAPI-style schema; the answer is returned as parsed JSON */
  schema: Record<string, unknown>;
  timeoutMs?: number;
}

type Attempt = { model: string; thinking: "minimal" | "low" | null; delayMs: number };
type Outcome = { ok: true; text: string } | { ok: false; status: number; detail: string };

async function callOnce(key: string, a: Attempt, payload: Record<string, unknown>, ms: number): Promise<Outcome> {
  const generationConfig = {
    ...(payload.generationConfig as object),
    ...(a.thinking ? { thinkingConfig: { thinkingLevel: a.thinking } } : {}),
  };
  const res = await fetch(`${API}/${encodeURIComponent(a.model)}:generateContent`, {
    method: "POST",
    signal: AbortSignal.timeout(ms),
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ ...payload, generationConfig }),
    cache: "no-store",
  });
  if (!res.ok) return { ok: false, status: res.status, detail: (await res.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 200) };
  const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
  const text =
    data.candidates?.[0]?.content?.parts
      ?.filter((p) => !p.thought)
      .map((p) => p.text ?? "")
      .join("") ?? "";
  return { ok: true, text };
}

/**
 * Returns parsed JSON from Gemini, or null on any failure (no key, timeout, bad output).
 * Tries the fast main model with minimal thinking, retries it once after a short pause if Google
 * is busy, then tries the backup model — all inside one time budget.
 */
export async function geminiJson<T>(prompt: string, { system, schema, timeoutMs = 9000 }: GeminiOptions): Promise<T | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const deadline = Date.now() + timeoutMs;
  const payload = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.2, maxOutputTokens: 2048, responseMimeType: "application/json", responseSchema: schema },
  };
  const main = aiModel();
  const backup = aiBackupModel();
  const queue: Attempt[] = [
    { model: main, thinking: "minimal", delayMs: 0 },
    { model: main, thinking: "minimal", delayMs: 700 },
    ...(backup !== main ? [{ model: backup, thinking: "low" as const, delayMs: 0 }] : []),
  ];
  for (let i = 0; i < queue.length; i++) {
    const a = queue[i];
    if (a.delayMs) await sleep(a.delayMs);
    const left = deadline - Date.now();
    if (left < 1000) break;
    try {
      const r = await callOnce(key, a, payload, Math.min(left, PER_ATTEMPT_MS));
      if (r.ok) return JSON.parse(r.text) as T;
      console.warn(`[ai] ${a.model} returned ${r.status} (${r.detail})`);
      // some models don't accept a thinking level: retry the same model once without it
      if (r.status === 400 && a.thinking && /thinking/i.test(r.detail)) queue.splice(i + 1, 0, { ...a, thinking: null, delayMs: 0 });
      else if (!RETRYABLE.has(r.status)) break;
    } catch (e) {
      console.warn(`[ai] ${a.model} failed (${(e as Error).name})`);
      if ((e as Error).name === "SyntaxError") break; // the model answered but not with valid JSON
    }
  }
  console.warn("[ai] using the rule-based fallback");
  return null;
}

/** Trims model output to a plain single-paragraph string of at most `max` characters. */
export const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
