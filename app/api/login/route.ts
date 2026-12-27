import { cookies } from "next/headers";
import { createSession, passwordMatches, SESSION_COOKIE, SESSION_SECONDS } from "@/lib/auth";
import { forbidden, isCrossSite } from "@/lib/http";
import { limit } from "@/lib/limits";

export async function POST(request: Request) {
  if (isCrossSite(request)) return forbidden();
  const password = process.env.APP_PASSWORD;
  if (!password) return Response.json({ error: "Login is not switched on" }, { status: 404 });
  // Vercel sets this header itself; elsewhere it can be forged, so it is not trusted.
  const address = process.env.VERCEL ? request.headers.get("x-forwarded-for")?.split(",")[0] : undefined;
  const limited = (await limit("login", address)) ?? (await limit("loginOverall"));
  if (limited) return limited;

  const given = ((await request.json().catch(() => null)) as { password?: unknown } | null)?.password;
  if (typeof given !== "string" || !passwordMatches(given, password)) {
    return Response.json({ error: "That password isn't right" }, { status: 401 });
  }
  const secure = new URL(request.url).protocol === "https:" || Boolean(process.env.VERCEL);
  (await cookies()).set(SESSION_COOKIE, createSession(password), {
    httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: SESSION_SECONDS,
  });
  return new Response(null, { status: 204 });
}
