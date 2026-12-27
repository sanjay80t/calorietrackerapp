// Server only. Optional single-password login, switched on by APP_PASSWORD.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "caloried_session";
export const SESSION_SECONDS = 30 * 24 * 60 * 60;

const sign = (value: string, password: string) =>
  createHmac("sha256", `caloried:${password}`).update(value).digest("hex");
const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export const passwordMatches = (given: string, password: string) => same(given, password);

/** "<expiry>.<signature>". Changing the password signs everyone out. */
export function createSession(password: string, now = Date.now()): string {
  const expires = String(now + SESSION_SECONDS * 1000);
  return `${expires}.${sign(expires, password)}`;
}

export function validSession(token: string | undefined, password: string, now = Date.now()): boolean {
  const [expires, signature] = (token ?? "").split(".");
  if (!expires || !signature || !(Number(expires) > now)) return false;
  return same(signature, sign(expires, password));
}
