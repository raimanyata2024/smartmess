/**
 * Fixed-window rate limiter kept in memory. Enough to stop password guessing and spam on a
 * single server; a multi-server deployment would move the counters to Redis.
 */
const g = globalThis as unknown as { __smartmessRate?: Map<string, { count: number; resetAt: number }> };
const buckets = (g.__smartmessRate ??= new Map());

/** Fixed-window, in-memory rate limiter: allows `max` calls per key per window, else says when to retry. */
export function rateLimit(
  key: string,
  max: number,
  windowMs: number,
  now = Date.now(),
): { ok: true } | { ok: false; retryAfterSec: number } {
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5000) for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
    return { ok: true };
  }
  if (b.count >= max) return { ok: false, retryAfterSec: Math.ceil((b.resetAt - now) / 1000) };
  b.count++;
  return { ok: true };
}

/** Clears a key, e.g. after a successful login. */
export function resetRateLimit(key: string) {
  buckets.delete(key);
}
