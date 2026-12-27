// Turns an Open Food Facts product into one loggable item.
import { MAX_NAME_LENGTH } from "./estimate.ts";
import { round1 } from "./nutrition.ts";
import type { EstimatedItem } from "./types.ts";

export const isBarcode = (value: string) => /^\d{8,14}$/.test(value);

export function parseProduct(body: unknown): EstimatedItem | null {
  const product = (body as { product?: Record<string, unknown> } | null)?.product;
  const nutriments = (product?.nutriments ?? {}) as Record<string, unknown>;
  const name = typeof product?.product_name === "string" ? product.product_name.trim() : "";
  if (!product || !name) return null;

  // Prefer the label's serving; fall back to 100 g.
  const perServing = Number.isFinite(Number(nutriments["energy-kcal_serving"]));
  const suffix = perServing ? "_serving" : "_100g";
  const read = (key: string) => Number(nutriments[`${key}${suffix}`]);
  const calories = read("energy-kcal");
  if (!Number.isFinite(calories) || calories < 0 || calories > 20_000) return null;
  const grams = (key: string) => {
    const value = read(key);
    return Number.isFinite(value) && value >= 0 && value <= 5_000 ? round1(value) : 0;
  };
  const size = typeof product.serving_size === "string" ? product.serving_size.trim() : "";
  const brand = typeof product.brands === "string" ? product.brands.split(",")[0].trim() : "";

  return {
    name: (brand ? `${name} (${brand})` : name).slice(0, MAX_NAME_LENGTH),
    portion: (perServing ? size || "1 serving" : "100 g").slice(0, MAX_NAME_LENGTH),
    calories: round1(calories),
    protein: grams("proteins"),
    carbs: grams("carbohydrates"),
    fat: grams("fat"),
  };
}
