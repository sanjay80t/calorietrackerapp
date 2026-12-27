import type { LogEntry, Nutrients } from "./types.ts";

export function totalNutrients(entries: readonly LogEntry[]): Nutrients {
  return entries.reduce<Nutrients>(
    (sum, e) => ({
      calories: sum.calories + e.calories * e.servings,
      protein: sum.protein + e.protein * e.servings,
      carbs: sum.carbs + e.carbs * e.servings,
      fat: sum.fat + e.fat * e.servings,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

/** Round to at most one decimal place for display. */
export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
