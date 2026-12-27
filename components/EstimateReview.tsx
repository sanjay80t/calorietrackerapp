"use client";

import { useState } from "react";
import { round1 } from "@/lib/nutrition";
import type { Estimate, EstimatedItem } from "@/lib/types";
import { MAX_SERVINGS, MIN_SERVINGS } from "@/lib/validation";
import { primaryButton, secondaryButton, Spinner } from "./Feedback";
import { useEnergy } from "./Unit";

export type ReviewedItem = EstimatedItem & { servings: number };

interface Props {
  estimate: Estimate;
  target: string; // e.g. "Lunch · Today"
  source?: string; // replaces the AI confidence line for other sources
  onConfirm: (items: ReviewedItem[]) => Promise<boolean>;
  onDone: () => void;
  onDiscard: () => void;
}

/** Nothing from the AI reaches the log until it is confirmed here. */
export default function EstimateReview({ estimate, target, source, onConfirm, onDone, onDiscard }: Props) {
  const { unit, format } = useEnergy();
  const [rows, setRows] = useState(() => estimate.items.map(() => ({ include: true, servings: "1" })));
  const [saving, setSaving] = useState(false);

  const chosen = estimate.items
    .map((item, i) => ({ ...item, servings: Number(rows[i].servings), include: rows[i].include }))
    .filter((item) => item.include);
  const valid = chosen.every((i) => i.servings >= MIN_SERVINGS && i.servings <= MAX_SERVINGS);
  const total = Math.round(chosen.reduce((sum, i) => sum + i.calories * (i.servings || 0), 0));

  const update = (index: number, change: Partial<(typeof rows)[number]>) =>
    setRows((all) => all.map((row, i) => (i === index ? { ...row, ...change } : row)));

  async function confirm(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    const saved = await onConfirm(chosen.map(({ include: _, ...item }) => item));
    setSaving(false);
    if (saved) onDone();
  }

  return (
    <form onSubmit={confirm} aria-label="Confirm foods" className="space-y-2">
      <p className="text-sm font-medium">
        Found {estimate.items.length} {estimate.items.length === 1 ? "food" : "foods"}. Check before adding.
      </p>
      <p className="text-xs text-stone-500">
        {source ?? `AI estimate, ${estimate.confidence} confidence.`} {estimate.notes}
      </p>
      <ul className="space-y-2">
        {estimate.items.map((item, i) => (
          <li key={i} className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-3">
            <input
              type="checkbox"
              checked={rows[i].include}
              onChange={(e) => update(i, { include: e.target.checked })}
              aria-label={`Include ${item.name}`}
              className="size-4 accent-navy"
            />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{item.name}</p>
              <p className="text-xs text-stone-500">
                {item.portion} · {format(item.calories)} {unit}
              </p>
              <p className="text-xs text-stone-500">
                Protein {round1(item.protein)} g, carbs {round1(item.carbs)} g, fat {round1(item.fat)} g
              </p>
            </div>
            <label className="text-xs text-stone-500">
              Portions
              <input
                type="number"
                required={rows[i].include}
                disabled={!rows[i].include}
                min={MIN_SERVINGS}
                max={MAX_SERVINGS}
                step={0.25}
                value={rows[i].servings}
                onChange={(e) => update(i, { servings: e.target.value })}
                aria-label={`Portions of ${item.name}`}
                className="mt-1 block w-16 rounded-lg border border-stone-300 px-2 py-1 text-sm text-stone-900 disabled:opacity-40"
              />
            </label>
          </li>
        ))}
      </ul>
      {saving && <Spinner label="Saving…" />}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={`${primaryButton} w-full`} disabled={saving || !chosen.length || !valid}>
          Add {chosen.length} {chosen.length === 1 ? "food" : "foods"} ({format(total)} {unit})
        </button>
        <p className="w-full text-center text-xs text-stone-500">Saves to {target}</p>
        <button type="button" className={`${secondaryButton} w-full`} onClick={onDiscard} disabled={saving}>
          Discard
        </button>
      </div>
    </form>
  );
}
