import { MAX_IMAGE_BYTES, sniffImageType } from "@/lib/estimate";
import { estimateNutrition, toResponse } from "@/lib/gemini";
import { forbidden, isCrossSite } from "@/lib/http";
import { limit } from "@/lib/limits";

export const maxDuration = 60;

const reject = (status: number, error: string) => Response.json({ error }, { status });
const TOO_LARGE = `image must be at most ${MAX_IMAGE_BYTES / 1024 / 1024} MB`;

export async function POST(request: Request) {
  if (isCrossSite(request)) return forbidden();
  // Refuse an oversized upload before reading it (allowing for multipart overhead).
  if (Number(request.headers.get("content-length")) > MAX_IMAGE_BYTES + 64 * 1024) {
    return reject(413, TOO_LARGE);
  }
  const form = await request.formData().catch(() => null);
  const image = form?.get("image");
  if (!(image instanceof File) || image.size === 0) {
    return reject(400, "Send multipart/form-data with a file field named 'image'");
  }
  if (image.size > MAX_IMAGE_BYTES) return reject(413, TOO_LARGE);

  const bytes = new Uint8Array(await image.arrayBuffer());
  const mimeType = sniffImageType(bytes);
  if (!mimeType) return reject(415, "image must be a JPEG, PNG, WEBP, HEIC or HEIF file");

  const limited = await limit("ai");
  if (limited) return limited;
  return toResponse(
    await estimateNutrition([
      { inlineData: { mimeType, data: Buffer.from(bytes).toString("base64") } },
      { text: "Identify the foods in this photo and estimate the portions shown." },
    ]),
  );
}
