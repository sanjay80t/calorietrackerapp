import { isDateKey } from "@/lib/dates";
import { getStore } from "@/lib/db";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const end = params.get("end");
  const days = Number(params.get("days") ?? 7);
  if (!isDateKey(end) || !Number.isInteger(days) || days < 1 || days > 90) {
    return Response.json({ error: "end must be YYYY-MM-DD and days 1 to 90" }, { status: 400 });
  }
  return Response.json(await (await getStore()).history(end, days));
}
