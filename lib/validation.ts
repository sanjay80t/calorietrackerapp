import { isDateKey } from "./dates.ts";
import { MAX_NAME_LENGTH } from "./estimate.ts";
import { findFood } from "./foods.ts";
import { isMeal, type MealType } from "./meals.ts";
import type { Food, NewRow, Preferences } from "./types.ts";

export const MIN_SERVINGS = 0.25;
export const MAX_SERVINGS = 20;
export const MIN_GOAL = 500;
export const MAX_GOAL = 10_000;
const MAX_ITEMS = 30;
const LIMITS = { calories: 20_000, protein: 5_000, carbs: 5_000, fat: 5_000 };

export type NewEntry =
  | { ok: true; date: string; meal: MealType; rows: NewRow[] }
  | { ok: false; error: string };

const fail = (error: string) => ({ ok: false as const, error });
const validServings = (n: unknown): n is number =>
  typeof n === "number" && n >= MIN_SERVINGS && n <= MAX_SERVINGS;
const validText = (s: unknown): s is string =>
  typeof s === "string" && s.trim() !== "" && s.length <= MAX_NAME_LENGTH;

/** A reviewed AI item: its nutrients come from the client, so bound every field. */
function parseItem(raw: unknown, foodId: string): NewRow | null {
  const item = (raw ?? {}) as Record<string, unknown>;
  const { name, portion, servings } = item;
  if (!validText(name) || !validText(portion) || !validServings(servings)) return null;
  const row = { foodId, name: name.trim(), serving: portion.trim(), servings,
    calories: 0, protein: 0, carbs: 0, fat: 0 };
  for (const key of ["calories", "protein", "carbs", "fat"] as const) {
    const value = item[key];
    if (typeof value !== "number" || !(value >= 0 && value <= LIMITS[key])) return null;
    row[key] = value;
  }
  return row;
}

/**
 * Either a built-in food (`foodId`, `servings`), looked up on the server,
 * or reviewed AI results (`source`, `items`).
 */
export function parseNewEntry(
  body: unknown,
  lookup: (id: string) => Food | undefined = findFood,
): NewEntry {
  if (typeof body !== "object" || body === null) return fail("Request body must be a JSON object");
  const { date, meal, foodId, servings, source, items } = body as Record<string, unknown>;
  if (!isDateKey(date)) return fail("date must be YYYY-MM-DD");
  if (!isMeal(meal)) return fail("Choose a meal");

  if (items !== undefined) {
    if (source !== "text" && source !== "photo" && source !== "barcode") {
      return fail("source must be text, photo or barcode");
    }
    if (!Array.isArray(items) || items.length === 0 || items.length > MAX_ITEMS) {
      return fail(`items must contain 1 to ${MAX_ITEMS} foods`);
    }
    const rows = items.map((item) => parseItem(item, source === "barcode" ? "barcode" : `ai-${source}`));
    if (rows.includes(null)) return fail("An item has a missing or out-of-range value");
    return { ok: true, date, meal, rows: rows as NewRow[] };
  }

  const food = typeof foodId === "string" ? lookup(foodId) : undefined;
  if (!food) return fail("Unknown food");
  if (!validServings(servings)) {
    return fail(`servings must be between ${MIN_SERVINGS} and ${MAX_SERVINGS}`);
  }
  const { id, ...rest } = food;
  return { ok: true, date, meal, rows: [{ ...rest, foodId: id, servings }] };
}

export function parseUpdate(
  body: unknown,
): { ok: true; servings: number; meal: MealType } | { ok: false; error: string } {
  const { servings, meal } = (body ?? {}) as Record<string, unknown>;
  if (!validServings(servings)) return fail(`servings must be between ${MIN_SERVINGS} and ${MAX_SERVINGS}`);
  if (!isMeal(meal)) return fail("Choose a meal");
  return { ok: true, servings, meal };
}

export function parseCustomFood(
  body: unknown,
): { ok: true; food: Omit<Food, "id"> } | { ok: false; error: string } {
  const input = (body ?? {}) as Record<string, unknown>;
  if (!validText(input.name) || !validText(input.serving)) return fail("Name and serving size are required");
  const food = { name: input.name.trim(), serving: input.serving.trim(), calories: 0, protein: 0, carbs: 0, fat: 0 };
  for (const key of ["calories", "protein", "carbs", "fat"] as const) {
    const value = input[key];
    if (typeof value !== "number" || !(value >= 0 && value <= LIMITS[key])) {
      return fail(`${key} must be between 0 and ${LIMITS[key]}`);
    }
    food[key] = value;
  }
  return { ok: true, food };
}

export const MACRO_GOAL_MAX = 1000;
const GOAL_RANGES = {
  calorieGoal: [MIN_GOAL, MAX_GOAL],
  proteinGoal: [1, MACRO_GOAL_MAX],
  carbsGoal: [1, MACRO_GOAL_MAX],
  fatGoal: [1, MACRO_GOAL_MAX],
} as const;

/** Any subset of the preferences; `null` clears a goal. */
export function parsePreferences(
  body: unknown,
): { ok: true; changes: Partial<Preferences> } | { ok: false; error: string } {
  if (typeof body !== "object" || body === null) return fail("Request body must be a JSON object");
  const input = body as Record<string, unknown>;
  const changes: Partial<Preferences> = {};
  for (const [field, [min, max]] of Object.entries(GOAL_RANGES)) {
    if (!(field in input)) continue;
    const value = input[field];
    if (value !== null && !(Number.isInteger(value) && (value as number) >= min && (value as number) <= max)) {
      return fail(`${field} must be a whole number from ${min} to ${max}`);
    }
    changes[field as keyof typeof GOAL_RANGES] = value as number | null;
  }
  if ("unit" in input) {
    if (input.unit !== "kcal" && input.unit !== "kJ") return fail("unit must be kcal or kJ");
    changes.unit = input.unit;
  }
  return { ok: true, changes };
}
