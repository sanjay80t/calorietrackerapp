"use client";

import { useState } from "react";
import { MEALS, mealLabel, type MealType } from "@/lib/meals";
import BarcodeMeal from "./BarcodeMeal";
import DescribeMeal from "./DescribeMeal";
import type { ReviewedItem } from "./EstimateReview";
import FoodSearch, { type OwnFoods } from "./FoodSearch";
import PhotoMeal from "./PhotoMeal";

const TABS = [
  ["quick", "Quick add"],
  ["text", "Describe"],
  ["photo", "Photo"],
  ["barcode", "Barcode"],
] as const;

interface Props {
  meal: MealType;
  onMealChange: (meal: MealType) => void;
  dayLabel: string;
  disabled: boolean;
  quickAdd: Omit<React.ComponentProps<typeof FoodSearch>, "disabled" | keyof OwnFoods> & OwnFoods;
  onAddItems: (source: "text" | "photo" | "barcode", items: ReviewedItem[]) => Promise<boolean>;
}

export default function AddFoodPanel({ meal, onMealChange, dayLabel, disabled, quickAdd, onAddItems }: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("quick");
  const target = `${mealLabel(meal)} · ${dayLabel}`;

  return (
    <section id="add-food" aria-labelledby="add-heading" className="scroll-mt-4 space-y-3 rounded-2xl border border-stone-200 p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="add-heading" tabIndex={-1} className="text-lg font-bold outline-none">
          Add food
        </h2>
        <label className="flex items-center gap-2 text-sm text-stone-600">
          to
          <select
            value={meal}
            onChange={(e) => onMealChange(e.target.value as MealType)}
            aria-label="Meal"
            className="h-9 rounded-lg border border-stone-300 bg-white px-2 font-semibold text-navy"
          >
            {MEALS.map((m) => (
              <option key={m} value={m}>
                {mealLabel(m)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div role="tablist" aria-label="How to add" className="grid grid-cols-4 gap-1 rounded-xl bg-stone-100 p-1">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            onClick={() => setTab(id)}
            className="rounded-lg px-1 py-1.5 text-xs font-medium whitespace-nowrap sm:text-sm text-stone-600 aria-selected:bg-white aria-selected:text-navy aria-selected:shadow-sm"
          >
            {label}
          </button>
        ))}
      </div>
      {/* All stay mounted so switching tabs doesn't lose a result. */}
      <div role="tabpanel" id="panel-quick" aria-labelledby="tab-quick" hidden={tab !== "quick"}>
        <FoodSearch {...quickAdd} disabled={disabled} />
      </div>
      <div role="tabpanel" id="panel-text" aria-labelledby="tab-text" hidden={tab !== "text"}>
        <DescribeMeal target={target} onConfirm={(items) => onAddItems("text", items)} />
      </div>
      <div role="tabpanel" id="panel-photo" aria-labelledby="tab-photo" hidden={tab !== "photo"}>
        <PhotoMeal target={target} onConfirm={(items) => onAddItems("photo", items)} />
      </div>
      <div role="tabpanel" id="panel-barcode" aria-labelledby="tab-barcode" hidden={tab !== "barcode"}>
        <BarcodeMeal target={target} onConfirm={(items) => onAddItems("barcode", items)} />
      </div>
    </section>
  );
}
