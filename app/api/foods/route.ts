import { getStore } from "@/lib/db";
import { forbidden, isCrossSite } from "@/lib/http";
import { parseCustomFood } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const store = await getStore();
  return Response.json({ custom: await store.customFoods(), favourites: await store.favourites() });
}

export async function POST(request: Request) {
  if (isCrossSite(request)) return forbidden();
  const parsed = parseCustomFood(await request.json().catch(() => null));
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  const food = await (await getStore()).addCustomFood(parsed.food);
  return Response.json({ food }, { status: 201 });
}
