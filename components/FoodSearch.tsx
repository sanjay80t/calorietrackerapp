"use client";

import { useState } from "react";
import { searchFoods } from "@/lib/foods";
import type { Food } from "@/lib/types";
import { MAX_SERVINGS, MIN_SERVINGS } from "@/lib/validation";
import CustomFoodForm, { type NewFood } from "./CustomFoodForm";
import { useEnergy } from "./Unit";

export interface OwnFoods {
  custom: Food[];
  favourites: string[];
}

interface Props extends OwnFoods {
  onAdd: (foodId: string, servings: number) => Promise<boolean>;
  onFavourite: (foodId: string, favourite: boolean) => void;
  onCreate: (food: NewFood) => Promise<boolean>;
  onDelete: (food: Food) => void;
  disabled: boolean;
}

export default function FoodSearch({ custom, favourites, onAdd, onFavourite, onCreate, onDelete, disabled }: Props) {
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const all = [...custom, ...searchFoods("")];
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = all.filter((f) => words.every((w) => f.name.toLowerCase().includes(w)));
  // Favourites first; otherwise the list order.
  const results = [...matches].sort((a, b) => Number(favourites.includes(b.id)) - Number(favourites.includes(a.id)));
  const starred = all.filter((f) => favourites.includes(f.id));

  return (
    <div className="space-y-2">
      {starred.length > 0 && (
        <div role="group" aria-label="One-tap favourites" className="flex flex-wrap gap-2">
          {starred.map((food) => (
            <button
              key={food.id}
              type="button"
              disabled={disabled}
              onClick={() => onAdd(food.id, 1)}
              className="rounded-full border border-navy/30 bg-sky-brand/10 px-3 py-1 text-sm text-navy hover:bg-navy hover:text-white disabled:opacity-50"
            >
              + {food.name}
            </button>
          ))}
        </div>
      )}
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search foods, e.g. idli"
        aria-label="Search foods"
        className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2 outline-none focus:border-navy focus:ring-2 focus:ring-sky-brand"
      />
      <ul className="max-h-80 divide-y divide-stone-100 overflow-y-auto rounded-xl border border-stone-200 md:max-h-[24rem]">
        {results.map((food) => (
          <FoodRow
            key={food.id}
            food={food}
            favourite={favourites.includes(food.id)}
            onAdd={onAdd}
            onFavourite={onFavourite}
            onDelete={food.id.startsWith("custom-") ? onDelete : undefined}
            disabled={disabled}
          />
        ))}
      </ul>
      {results.length === 0 && (
        <p className="text-sm text-stone-500">No foods match “{query}”. Create it below, or try the Describe tab.</p>
      )}
      {creating ? (
        <CustomFoodForm initialName={query} onCreate={onCreate} onClose={() => setCreating(false)} />
      ) : (
        <button type="button" className="text-sm font-semibold text-navy underline" onClick={() => setCreating(true)}>
          Create your own food
        </button>
      )}
    </div>
  );
}

interface RowProps {
  food: Food;
  favourite: boolean;
  onAdd: Props["onAdd"];
  onFavourite: Props["onFavourite"];
  onDelete?: Props["onDelete"];
  disabled: boolean;
}

function FoodRow({ food, favourite, onAdd, onFavourite, onDelete, disabled }: RowProps) {
  const [servings, setServings] = useState("1");
  const [busy, setBusy] = useState(false);
  const { unit, format } = useEnergy();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    if (await onAdd(food.id, Number(servings))) setServings("1");
    setBusy(false);
  }

  return (
    <li className="px-2 py-2.5 hover:bg-navy/[0.03]">
      <form onSubmit={submit} className="flex flex-wrap items-center justify-end gap-2 sm:flex-nowrap">
        <button
          type="button"
          aria-pressed={favourite}
          aria-label={`Favourite ${food.name}`}
          onClick={() => onFavourite(food.id, !favourite)}
          className="grid size-8 shrink-0 place-items-center rounded-full text-lg text-stone-400 hover:bg-navy/5 aria-pressed:text-navy"
        >
          {favourite ? "★" : "☆"}
        </button>
        <div className="min-w-0 flex-1 basis-[calc(100%-2.5rem)] sm:basis-0">
          <p className="font-medium">{food.name}</p>
          <p className="text-xs text-stone-500">
            {food.serving} · {format(food.calories)} {unit}
            {onDelete && (
              <button type="button" className="ml-2 text-red-brand underline" onClick={() => onDelete(food)}>
                Delete<span className="sr-only"> {food.name}</span>
              </button>
            )}
          </p>
        </div>
        <input
          type="number"
          required
          min={MIN_SERVINGS}
          max={MAX_SERVINGS}
          step={0.25}
          value={servings}
          onChange={(e) => setServings(e.target.value)}
          aria-label={`Servings of ${food.name}`}
          className="h-9 w-14 rounded-lg border border-stone-300 px-2 text-sm"
        />
        <button
          type="submit"
          disabled={disabled || busy}
          aria-label={`Add ${food.name}`}
          className="h-9 rounded-lg border border-navy px-3 text-sm font-semibold text-navy hover:bg-navy hover:text-white disabled:opacity-50"
        >
          Add
        </button>
      </form>
    </li>
  );
}
