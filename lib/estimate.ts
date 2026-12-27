// Input checks and output parsing for AI estimates. No network access here.
import { round1 } from "./nutrition.ts";
import type { EstimatedItem, Estimate, Nutrients } from "./types.ts";

export const MAX_DESCRIPTION_LENGTH = 500;
export const MAX_NAME_LENGTH = 120;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const NUTRIENT_KEYS = ["calories", "protein", "carbs", "fat"] as const;

/** JSON schema Gemini must answer with. Totals are computed here, not by the model. */
export const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      description: "One entry per food or drink. Empty if there is no food.",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          portion: { type: "string", description: "Assumed amount, e.g. '1 cup (158 g)'" },
          calories: { type: "number", description: "kcal for the whole portion" },
          protein: { type: "number", description: "grams for the whole portion" },
          carbs: { type: "number", description: "grams for the whole portion" },
          fat: { type: "number", description: "grams for the whole portion" },
        },
        required: ["name", "portion", ...NUTRIENT_KEYS],
      },
    },
    confidence: { type: "string", enum: ["low", "medium", "high"] },
    notes: { type: "string", description: "Main assumptions, in one or two sentences" },
  },
  required: ["items", "confidence", "notes"],
};

export function parseDescription(
  body: unknown,
): { ok: true; description: string } | { ok: false; error: string } {
  const value = (body as { description?: unknown } | null)?.description;
  const description = typeof value === "string" ? value.trim() : "";
  if (!description) return { ok: false, error: "description is required" };
  if (description.length > MAX_DESCRIPTION_LENGTH) {
    return { ok: false, error: `description must be at most ${MAX_DESCRIPTION_LENGTH} characters` };
  }
  return { ok: true, description };
}

/** Identify the image type from its first bytes; the client's label is not trusted. */
export function sniffImageType(bytes: Uint8Array): string | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(4, 8) === "ftyp") {
    const brand = ascii(8, 12);
    if (["heic", "heix"].includes(brand)) return "image/heic";
    if (["mif1", "heif"].includes(brand)) return "image/heif";
  }
  return null;
}

/** Check the model's JSON and add totals. Returns null if it is not usable. */
export function parseEstimate(text: string): Estimate | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const { items, confidence, notes } = (data ?? {}) as Record<string, unknown>;
  if (!Array.isArray(items)) return null;
  if (confidence !== "low" && confidence !== "medium" && confidence !== "high") return null;

  const parsed: EstimatedItem[] = [];
  const total: Nutrients = { calories: 0, protein: 0, carbs: 0, fat: 0 };
  for (const raw of items) {
    const item = (raw ?? {}) as Record<string, unknown>;
    if (typeof item.name !== "string" || !item.name.trim() || typeof item.portion !== "string") {
      return null;
    }
    const nutrients = { ...total };
    for (const key of NUTRIENT_KEYS) {
      const value = item[key];
      if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
      nutrients[key] = round1(value);
    }
    parsed.push({
      name: item.name.trim().slice(0, MAX_NAME_LENGTH),
      portion: item.portion.trim().slice(0, MAX_NAME_LENGTH),
      ...nutrients,
    });
  }
  for (const item of parsed) {
    for (const key of NUTRIENT_KEYS) total[key] = round1(total[key] + item[key]);
  }
  return { items: parsed, total, confidence, notes: typeof notes === "string" ? notes : "" };
}
