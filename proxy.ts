import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, validSession } from "./lib/auth";

const PUBLIC = ["/login", "/api/login", "/privacy"];

export function proxy(request: NextRequest) {
  const password = process.env.APP_PASSWORD;
  const { pathname } = request.nextUrl;

  if (!password) {
    // Local use needs no login. A deployment must never be open to the internet.
    return process.env.VERCEL
      ? new NextResponse("Set APP_PASSWORD before using this deployment.", { status: 503 })
      : NextResponse.next();
  }
  if (PUBLIC.includes(pathname) || validSession(request.cookies.get(SESSION_COOKIE)?.value, password)) {
    return NextResponse.next();
  }
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = { matcher: ["/((?!_next/static|_next/image|icon.svg).*)"] };
