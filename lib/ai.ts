/**
 * Minimal Google Gemini client (REST, no SDK). Server-only: the key never reaches the browser.
 *
 * Every caller has a rule-based fallback, so the app behaves the same — just less fluently —
 * when GEMINI_API_KEY is missing, the quota is exhausted, or the call is slow.
 */
const API = "https://generativelanguage.googleapis.com/v1beta/models";

export const aiEnabled = () => Boolean(process.env.GEMINI_API_KEY);
export const aiModel = () => process.env.GEMINI_MODEL || "gemini-flash-latest";
/** Lighter model tried once when the main one is overloaded (429/5xx), which happens at peak hours. */
export const aiBackupModel = () => process.env.GEMINI_BACKUP_MODEL || "gemini-3.5-flash-lite";
const RETRYABLE = new Set([429, 500, 502, 503, 504]);

interface GeminiOptions {
  /** instructions the model must follow regardless of what the user text says */
  system: string;
  /** OpenAPI-style schema; the answer is returned as parsed JSON */
  schema: Record<string, unknown>;
  timeoutMs?: number;
}

/** Returns parsed JSON from Gemini, or null on any failure (no key, timeout, bad output). */
export async function geminiJson<T>(prompt: string, { system, schema, timeoutMs = 9000 }: GeminiOptions): Promise<T | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs); // one budget shared by both attempts
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.2, maxOutputTokens: 4096, responseMimeType: "application/json", responseSchema: schema },
  });
  const models = [...new Set([aiModel(), aiBackupModel()])];
  try {
    for (const [i, model] of models.entries()) {
      const res = await fetch(`${API}/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        signal: ctrl.signal,
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body,
        cache: "no-store",
      });
      if (!res.ok) {
        const retry = RETRYABLE.has(res.status) && i < models.length - 1;
        const detail = (await res.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 200);
        console.warn(`[ai] ${model} returned ${res.status} (${detail}); ${retry ? "trying the backup model" : "using the rule-based fallback"}`);
        if (retry) continue;
        return null;
      }
      const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
      return JSON.parse(text) as T;
    }
    return null;
  } catch (e) {
    console.warn(`[ai] Gemini call failed (${(e as Error).name}); using the rule-based fallback`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Trims model output to a plain single-paragraph string of at most `max` characters. */
export const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
