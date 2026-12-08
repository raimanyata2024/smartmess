/** Helpers shared by the server actions. Not a "use server" module: nothing here is callable from the browser. */
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

export type Result = { ok: boolean; message: string };

/** Every action can change numbers shown on many pages (wallet, headcount, complaints), so refresh them all. */
export const revalidateAll = () => revalidatePath("/", "layout");

/** Best-effort client IP from the proxy headers, used only as a rate-limit key. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? h.get("x-real-ip") ?? "local").split(",")[0].trim();
}
