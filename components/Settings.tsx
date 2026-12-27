"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import type { Preferences } from "@/lib/types";
import type { EnergyUnit } from "@/lib/units";
import { MACRO_GOAL_MAX } from "@/lib/validation";
import { primaryButton, secondaryButton } from "./Feedback";

const MACROS = [
  ["proteinGoal", "Protein"],
  ["carbsGoal", "Carbs"],
  ["fatGoal", "Fat"],
] as const;

interface Props {
  open: boolean;
  onClose: () => void;
  preferences: Preferences;
  signedIn: boolean;
  onSave: (changes: Partial<Preferences>) => Promise<boolean>;
}

export default function Settings({ open, onClose, preferences, signedIn, onSave }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [unit, setUnit] = useState<EnergyUnit>("kcal");
  const [goals, setGoals] = useState({ proteinGoal: "", carbsGoal: "", fatGoal: "" });
  const [failed, setFailed] = useState(false);

  // Start from the saved values each time the dialog opens.
  useEffect(() => {
    if (!open) return dialog.current?.close();
    setUnit(preferences.unit);
    setFailed(false);
    setGoals({
      proteinGoal: String(preferences.proteinGoal ?? ""),
      carbsGoal: String(preferences.carbsGoal ?? ""),
      fatGoal: String(preferences.fatGoal ?? ""),
    });
    dialog.current?.showModal();
  }, [open, preferences]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const macros = Object.fromEntries(MACROS.map(([key]) => [key, goals[key] === "" ? null : Number(goals[key])]));
    if (await onSave({ unit, ...macros })) onClose();
    else setFailed(true);
  }

  async function signOut() {
    await api("/api/logout", { method: "POST" }).catch(() => {});
    window.location.assign("/login");
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="settings-heading"
      className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-2xl p-5 text-stone-900 backdrop:bg-navy/40"
    >
      <form onSubmit={submit} className="space-y-4">
        <h2 id="settings-heading" className="text-lg font-bold">
          Settings
        </h2>
        <label className="flex items-center justify-between gap-3 text-sm">
          Energy unit
          <select value={unit} onChange={(e) => setUnit(e.target.value as EnergyUnit)} className="h-9 rounded-lg border border-stone-300 bg-white px-2">
            <option value="kcal">Calories (kcal)</option>
            <option value="kJ">Kilojoules (kJ)</option>
          </select>
        </label>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-navy">Daily macro goals, in grams</legend>
          <p className="text-xs text-stone-500">Leave a box empty for no goal.</p>
          {MACROS.map(([key, label]) => (
            <label key={key} className="flex items-center justify-between gap-3 text-sm">
              {label}
              <input
                type="number"
                min={1}
                max={MACRO_GOAL_MAX}
                step={1}
                value={goals[key]}
                onChange={(e) => setGoals((g) => ({ ...g, [key]: e.target.value }))}
                className="h-9 w-24 rounded-lg border border-stone-300 px-2"
              />
            </label>
          ))}
        </fieldset>
        {failed && <p role="alert" className="text-sm text-red-700">Your settings weren't saved. Please try again.</p>}
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className={primaryButton}>
            Save settings
          </button>
          <button type="button" className={secondaryButton} onClick={onClose}>
            Cancel
          </button>
          {signedIn && (
            <button type="button" className="ml-auto text-sm text-red-brand underline" onClick={signOut}>
              Sign out
            </button>
          )}
        </div>
        <p className="text-xs">
          <a href="/privacy" className="text-red-brand underline">
            How your data is used
          </a>
        </p>
      </form>
    </dialog>
  );
}
