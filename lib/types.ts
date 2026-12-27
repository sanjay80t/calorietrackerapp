export interface Nutrients {
  calories: number; // kcal
  protein: number; // grams
  carbs: number; // grams
  fat: number; // grams
}

import type { MealType } from "./meals.ts";
import type { EnergyUnit } from "./units.ts";

/** A food in the built-in list. Nutrients are for one serving. */
export interface Food extends Nutrients {
  id: string;
  name: string;
  serving: string;
}

/** What gets written to the log. */
export interface NewRow extends Nutrients {
  foodId: string; // built-in food id, or "ai-text" / "ai-photo"
  name: string;
  serving: string;
  servings: number;
}

export interface DayTotal extends Nutrients {
  date: string;
}

export interface History {
  days: DayTotal[];
  meals: (Nutrients & { meal: MealType | null })[];
  foods: (Nutrients & { name: string; times: number })[];
}

export interface Preferences {
  calorieGoal: number | null; // kcal
  proteinGoal: number | null; // grams
  carbsGoal: number | null;
  fatGoal: number | null;
  unit: EnergyUnit;
}

/** One logged item. Nutrients are per serving, copied when logged. */
export interface LogEntry extends NewRow {
  id: number;
  date: string; // YYYY-MM-DD, the user's local day
  meal: MealType | null; // null for entries logged before meals existed
}

/** One food found by AI. Nutrients are for the whole portion eaten. */
export interface EstimatedItem extends Nutrients {
  name: string;
  portion: string;
}

export interface Estimate {
  items: EstimatedItem[];
  total: Nutrients;
  confidence: "low" | "medium" | "high";
  notes: string;
}
