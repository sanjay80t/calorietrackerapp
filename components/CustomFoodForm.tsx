"use client";

import { useState } from "react";
import { primaryButton, secondaryButton } from "./Feedback";

export interface NewFood {
  name: string;
  serving: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

const NUMBERS = [
  ["calories", "Calories (kcal)"],
  ["protein", "Protein (g)"],
  ["carbs", "Carbs (g)"],
  ["fat", "Fat (g)"],
] as const;

const field = "mt-1 block h-9 w-full rounded-lg border border-stone-300 px-2 text-sm text-stone-900";

interface Props {
  initialName: string;
  onCreate: (food: NewFood) => Promise<boolean>;
  onClose: () => void;
}

export default function CustomFoodForm({ initialName, onCreate, onClose }: Props) {
  const [values, setValues] = useState({ name: initialName, serving: "1 serving", calories: "", protein: "", carbs: "", fat: "" });
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const { name, serving } = values;
    const numbers = Object.fromEntries(NUMBERS.map(([key]) => [key, Number(values[key])]));
    if (await onCreate({ name, serving, ...(numbers as Omit<NewFood, "name" | "serving">) })) onClose();
    setBusy(false);
  }

  return (
    <form onSubmit={submit} aria-label="Create your own food" className="space-y-2 rounded-xl border border-stone-200 p-3">
      <label className="block text-xs text-stone-600">
        Food name
        <input required autoFocus maxLength={120} value={values.name} onChange={set("name")} className={field} />
      </label>
      <label className="block text-xs text-stone-600">
        Serving size
        <input required maxLength={120} value={values.serving} onChange={set("serving")} className={field} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        {NUMBERS.map(([key, label]) => (
          <label key={key} className="text-xs text-stone-600">
            {label}
            <input type="number" required min={0} max={key === "calories" ? 20000 : 5000} step="any" value={values[key]} onChange={set(key)} className={field} />
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <button type="submit" className={primaryButton} disabled={busy}>
          Save food
        </button>
        <button type="button" className={secondaryButton} onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  );
}
