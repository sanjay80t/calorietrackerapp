import { getStore } from "@/lib/db";
import { forbidden, isCrossSite } from "@/lib/http";
import { parseUpdate } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

const readId = async ({ params }: Context) => {
  const id = Number((await params).id);
  return Number.isInteger(id) && id > 0 ? id : null;
};
const invalid = () => Response.json({ error: "Invalid id" }, { status: 400 });
const missing = () => Response.json({ error: "Entry not found" }, { status: 404 });

export async function PATCH(request: Request, context: Context) {
  if (isCrossSite(request)) return forbidden();
  const id = await readId(context);
  if (!id) return invalid();
  const parsed = parseUpdate(await request.json().catch(() => null));
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  const entry = await (await getStore()).update(id, parsed.servings, parsed.meal);
  return entry ? Response.json({ entry }) : missing();
}

export async function DELETE(request: Request, context: Context) {
  if (isCrossSite(request)) return forbidden();
  const id = await readId(context);
  if (!id) return invalid();
  return (await (await getStore()).remove(id)) ? new Response(null, { status: 204 }) : missing();
}
