import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Joins class names and resolves Tailwind conflicts. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Formats rupees, e.g. ₹1,250. */
export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

/** Capitalises the first letter. */
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Returns a value that must exist (a record looked up by id, an optional field set earlier in the same flow),
 * or throws a clear error naming what was missing — instead of failing later on `undefined`.
 */
export function must<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`${what} not found`);
  return value;
}
