import { getStore } from "@/lib/db";
import { forbidden, isCrossSite } from "@/lib/http";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (isCrossSite(request)) return forbidden();
  const removed = await (await getStore()).removeCustomFood((await params).id);
  return removed ? new Response(null, { status: 204 }) : Response.json({ error: "Food not found" }, { status: 404 });
}
