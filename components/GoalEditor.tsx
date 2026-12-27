"use client";

import { useState } from "react";
import { fromKcal, toKcal } from "@/lib/units";
import { MAX_GOAL, MIN_GOAL } from "@/lib/validation";
import { primaryButton } from "./Feedback";
import { useEnergy } from "./Unit";

interface Props {
  goal: number | null;
  onSave: (calories: number | null) => Promise<boolean>;
}

export default function GoalEditor({ goal, onSave }: Props) {
  const [value, setValue] = useState<string | null>(null); // null = not editing
  const [busy, setBusy] = useState(false);
  const { unit } = useEnergy();
  async function save(calories: number | null) {
    setBusy(true);
    if (await onSave(calories)) setValue(null);
    setBusy(false);
  }

  if (value === null) {
    return (
      <button
        type="button"
        className={goal === null ? primaryButton : "text-sm text-sky-brand underline"}
        onClick={() => setValue(String(Math.round(fromKcal(goal ?? 2000, unit))))}
      >
        {goal === null ? "Set a daily goal" : "Edit goal"}
      </button>
    );
  }
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        save(Math.round(toKcal(Number(value), unit)));
      }}
    >
      <label className="text-sm">
        Daily goal ({unit}){" "}
        <input
          type="number"
          required
          autoFocus
          min={Math.ceil(fromKcal(MIN_GOAL, unit))}
          max={Math.floor(fromKcal(MAX_GOAL, unit))}
          step={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-24 rounded-lg bg-white px-2 py-1 text-stone-900"
        />
      </label>
      <button type="submit" className={primaryButton} disabled={busy}>
        Save
      </button>
      {goal !== null && (
        <button type="button" className="text-sm text-sky-brand underline" disabled={busy} onClick={() => save(null)}>
          Clear
        </button>
      )}
      <button type="button" className="text-sm text-sky-brand underline" onClick={() => setValue(null)}>
        Cancel
      </button>
    </form>
  );
}
