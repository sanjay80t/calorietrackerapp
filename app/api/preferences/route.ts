import { getStore } from "@/lib/db";
import { forbidden, isCrossSite } from "@/lib/http";
import { parsePreferences } from "@/lib/validation";

export const dynamic = "force-dynamic";

const current = async () => ({
  ...(await (await getStore()).getPreferences()),
  signedIn: Boolean(process.env.APP_PASSWORD),
});

export async function GET() {
  return Response.json(await current());
}

export async function PUT(request: Request) {
  if (isCrossSite(request)) return forbidden();
  const parsed = parsePreferences(await request.json().catch(() => null));
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  await (await getStore()).savePreferences(parsed.changes);
  return Response.json(await current());
}
