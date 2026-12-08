import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";

/**
 * Signs sessions and QR passes. Set APP_SECRET in production. Without it, production
 * falls back to a random per-process secret (never a guessable constant): secure,
 * but logins and passes reset on restart. Local dev uses a fixed value for convenience.
 */
function resolveSecret(): string {
  if (process.env.APP_SECRET) return process.env.APP_SECRET;
  if (process.env.NODE_ENV === "production") {
    console.warn("[smartmess] APP_SECRET is not set; using a random secret. Sessions will reset on restart.");
    return randomBytes(32).toString("hex");
  }
  return "smartmess-local-dev-only";
}

/** Signing key for sessions and passes, from APP_SECRET (random per process if unset). */
export const APP_SECRET = resolveSecret();

/** Random unique id with an optional prefix, e.g. id("u_"). */
export function id(prefix = ""): string {
  return prefix + randomBytes(6).toString("hex");
}

/** scrypt hash with a per-user random salt, stored as salt:hash. */
export function hashPassword(pw: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pw, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

/** Checks a password against a stored scrypt hash in constant time. */
export function verifyPassword(pw: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const test = scryptSync(pw, salt, 32);
  const real = Buffer.from(hash, "hex");
  return real.length === test.length && timingSafeEqual(real, test);
}

/** HMAC-SHA256 of the data, base64url-encoded. */
export function hmac(data: string, key = APP_SECRET): string {
  return createHmac("sha256", key).update(data).digest("base64url");
}

/** Constant-time string comparison, so signature checks don't leak timing. */
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
