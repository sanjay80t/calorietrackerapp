import { getStore } from "@/lib/db";
import { findFood } from "@/lib/foods";
import { forbidden, isCrossSite } from "@/lib/http";

export async function PUT(request: Request) {
  if (isCrossSite(request)) return forbidden();
  const { foodId, favourite } = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const store = await getStore();
  if (typeof foodId !== "string" || typeof favourite !== "boolean" ||
      !(findFood(foodId) || (await store.customFood(foodId)))) {
    return Response.json({ error: "Send a known foodId and favourite true or false" }, { status: 400 });
  }
  await store.setFavourite(foodId, favourite);
  return new Response(null, { status: 204 });
}
