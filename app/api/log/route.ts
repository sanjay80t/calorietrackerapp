import { isDateKey } from "@/lib/dates";
import { getStore } from "@/lib/db";
import { findFood } from "@/lib/foods";
import { forbidden, isCrossSite } from "@/lib/http";
import { parseNewEntry } from "@/lib/validation";

export async function GET(request: Request) {
  const date = new URL(request.url).searchParams.get("date");
  if (!isDateKey(date)) {
    return Response.json({ error: "date must be YYYY-MM-DD" }, { status: 400 });
  }
  return Response.json({ entries: await (await getStore()).list(date) });
}

export async function POST(request: Request) {
  if (isCrossSite(request)) return forbidden();
  const body = (await request.json().catch(() => null)) as { foodId?: unknown } | null;
  const store = await getStore();
  const own = typeof body?.foodId === "string" ? await store.customFood(body.foodId) : undefined;
  const parsed = parseNewEntry(body, (id) => (own?.id === id ? own : findFood(id)));
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  const entries = await store.add(parsed.date, parsed.meal, parsed.rows);
  return Response.json({ entries }, { status: 201 });
}
