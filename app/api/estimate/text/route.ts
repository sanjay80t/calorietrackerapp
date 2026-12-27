import { parseDescription } from "@/lib/estimate";
import { estimateNutrition, toResponse } from "@/lib/gemini";
import { forbidden, isCrossSite } from "@/lib/http";
import { limit } from "@/lib/limits";

export const maxDuration = 60;

export async function POST(request: Request) {
  if (isCrossSite(request)) return forbidden();
  const body: unknown = await request.json().catch(() => null);
  const parsed = parseDescription(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  const limited = await limit("ai");
  if (limited) return limited;
  return toResponse(await estimateNutrition([{ text: `Meal: ${parsed.description}` }]));
}
