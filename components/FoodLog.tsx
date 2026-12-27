import { useState } from "react";
import { MEALS, mealLabel, type MealType } from "@/lib/meals";
import { round1, totalNutrients } from "@/lib/nutrition";
import type { LogEntry } from "@/lib/types";
import { MAX_SERVINGS, MIN_SERVINGS } from "@/lib/validation";
import { primaryButton } from "./Feedback";
import { useEnergy } from "./Unit";

// These four are always shown, so a new user can see where food will go.
const ALWAYS: readonly MealType[] = ["breakfast", "lunch", "snack", "dinner"];

interface Props {
  entries: LogEntry[] | null;
  onRemove: (entry: LogEntry) => Promise<void>;
  onAddTo: (meal: MealType) => void;
  onEdit: (entry: LogEntry, servings: number, meal: MealType) => Promise<boolean>;
}

export default function FoodLog({ entries, onRemove, onAddTo, onEdit }: Props) {
  const { unit, format } = useEnergy();
  // Entries logged before meals existed are grouped under "Other".
  const groups = [...MEALS, null]
    .map((meal) => ({ meal, items: entries?.filter((e) => e.meal === meal) ?? [] }))
    .filter(({ meal, items }) => items.length > 0 || (meal !== null && ALWAYS.includes(meal)));

  return (
    <section aria-labelledby="log-heading">
      <h2 id="log-heading" className="mb-3 text-lg font-bold">
        Food log
      </h2>
      {entries === null ? (
        <div role="status" aria-label="Loading your food log" className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-stone-100" />
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          {entries.length === 0 && (
            <p className="text-sm text-stone-600">Nothing logged yet. Pick a meal below to add your first food.</p>
          )}
          {groups.map(({ meal, items }) => {
            const name = meal ? mealLabel(meal) : "Other";
            return (
              <div key={name} role="group" aria-label={name}>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <h3 className="text-sm font-bold">
                    {name}
                    {items.length > 0 && (
                      <span className="ml-2 font-body font-normal text-stone-500 tabular-nums">
                        {format(totalNutrients(items).calories)} {unit}
                      </span>
                    )}
                  </h3>
                  {meal && items.length > 0 && (
                    <button type="button" className="rounded-lg px-2 text-sm font-semibold text-navy hover:bg-navy/5" onClick={() => onAddTo(meal)}>
                      + Add<span className="sr-only"> to {name}</span>
                    </button>
                  )}
                </div>
                {items.length === 0 && meal ? (
                  <button
                    type="button"
                    onClick={() => onAddTo(meal)}
                    className="w-full rounded-2xl border border-dashed border-stone-300 bg-stone-50 px-4 py-3 text-left text-sm text-stone-600 hover:border-navy hover:text-navy"
                  >
                    + Add {name.toLowerCase()}
                  </button>
                ) : (
                  <ul className="space-y-2">
                    {items.map((e) => (
                      <Entry key={e.id} entry={e} onRemove={onRemove} onEdit={onEdit} />
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function Entry({ entry: e, onRemove, onEdit }: { entry: LogEntry } & Pick<Props, "onRemove" | "onEdit">) {
  const { unit, format } = useEnergy();
  const [confirming, setConfirming] = useState(false);
  const [draft, setDraft] = useState<{ servings: string; meal: MealType } | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    if (await onEdit(e, Number(draft.servings), draft.meal)) setDraft(null);
    setSaving(false);
  }

  return (
    <li className="flex items-start gap-2 rounded-2xl border border-stone-200 bg-white py-3 pr-2 pl-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-semibold">{e.name}</p>
          <p className="font-heading font-bold whitespace-nowrap text-navy tabular-nums">
            {format(e.calories * e.servings)} <span className="text-xs font-semibold">{unit}</span>
          </p>
        </div>
        <p className="text-xs text-stone-600">
          {e.servings} × {e.serving}
          {e.foodId.startsWith("ai-") && (
            <span className="ml-2 inline-block rounded-full bg-sky-brand/20 px-2 whitespace-nowrap text-navy">AI estimate</span>
          )}
          {!draft && (
            <button
              type="button"
              className="ml-2 font-semibold text-navy underline"
              aria-label={`Edit ${e.name}`}
              onClick={() => setDraft({ servings: String(e.servings), meal: e.meal ?? "snack" })}
            >
              Edit
            </button>
          )}
        </p>
        <p className="mt-1 text-xs text-stone-500">
          Protein {round1(e.protein * e.servings)} g, carbs {round1(e.carbs * e.servings)} g, fat{" "}
          {round1(e.fat * e.servings)} g
        </p>
        {draft && (
          <form onSubmit={submit} className="mt-2 flex flex-wrap items-end gap-2 text-sm">
            <label className="text-xs text-stone-600">
              Portions
              <input
                type="number"
                required
                autoFocus
                min={MIN_SERVINGS}
                max={MAX_SERVINGS}
                step={0.01}
                value={draft.servings}
                onChange={(event) => setDraft({ ...draft, servings: event.target.value })}
                aria-label={`Portions of ${e.name}`}
                className="mt-1 block h-9 w-20 rounded-lg border border-stone-300 px-2 text-sm text-stone-900"
              />
            </label>
            <label className="text-xs text-stone-600">
              Meal
              <select
                value={draft.meal}
                onChange={(event) => setDraft({ ...draft, meal: event.target.value as MealType })}
                aria-label={`Meal for ${e.name}`}
                className="mt-1 block h-9 rounded-lg border border-stone-300 bg-white px-2 text-sm text-stone-900"
              >
                {MEALS.map((m) => (
                  <option key={m} value={m}>
                    {mealLabel(m)}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className={primaryButton} disabled={saving}>
              Save
            </button>
            <button type="button" className="h-9 text-stone-600 underline" onClick={() => setDraft(null)}>
              Cancel
            </button>
          </form>
        )}
        {confirming && (
          <p className="mt-2 flex items-center justify-end gap-4 text-sm">
            <span className="mr-auto">Remove this food?</span>
            <button type="button" autoFocus className="font-semibold text-red-brand underline" onClick={() => onRemove(e)}>
              Remove
            </button>
            <button type="button" className="text-stone-600 underline" onClick={() => setConfirming(false)}>
              Keep
            </button>
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        disabled={confirming}
        aria-label={`Remove ${e.name}`}
        className="grid size-8 shrink-0 place-items-center rounded-full text-stone-400 hover:bg-red-50 hover:text-red-brand disabled:invisible"
      >
        ✕
      </button>
    </li>
  );
}
