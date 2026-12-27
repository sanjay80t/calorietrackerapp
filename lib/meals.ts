export const MEALS = ["breakfast", "brunch", "lunch", "snack", "dinner", "supper"] as const;

export type MealType = (typeof MEALS)[number];

export const mealLabel = (meal: MealType) => meal[0].toUpperCase() + meal.slice(1);

export const isMeal = (value: unknown): value is MealType =>
  (MEALS as readonly unknown[]).includes(value);

/** A sensible starting choice for the time of day; the user can change it. */
export function mealForHour(hour: number): MealType {
  if (hour >= 4 && hour < 11) return "breakfast";
  if (hour >= 11 && hour < 12) return "brunch";
  if (hour >= 12 && hour < 15) return "lunch";
  if (hour >= 15 && hour < 18) return "snack";
  if (hour >= 18 && hour < 22) return "dinner";
  return "supper";
}
