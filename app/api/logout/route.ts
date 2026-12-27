import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/auth";
import { forbidden, isCrossSite } from "@/lib/http";

export async function POST(request: Request) {
  if (isCrossSite(request)) return forbidden();
  (await cookies()).delete(SESSION_COOKIE);
  return new Response(null, { status: 204 });
}
