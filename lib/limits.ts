// Server only: protects the AI quota, the barcode service and the login form.
import { getStore } from "./db.ts";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const setting = (name: string, fallback: number) => Number(process.env[name]) || fallback;

const LIMITS = {
  ai: () => [[setting("AI_LIMIT_PER_MINUTE", 10), MINUTE], [setting("AI_LIMIT_PER_DAY", 200), DAY]] as const,
  barcode: () => [[30, MINUTE]] as const,
  login: () => [[10, 15 * MINUTE]] as const,
  loginOverall: () => [[100, 15 * MINUTE]] as const,
};

/** Returns a 429 response when over the limit, otherwise null. */
/** `who` counts callers separately. */
export async function limit(kind: keyof typeof LIMITS, who?: string): Promise<Response | null> {
  const store = await getStore();
  if (await store.takeSlot(who ? `${kind}:${who}` : kind, LIMITS[kind]())) return null;
  return Response.json({ error: "Too many requests. Please wait and try again." }, { status: 429 });
}
