"use client";

import { round1, totalNutrients } from "@/lib/nutrition";
import type { LogEntry } from "@/lib/types";
import { useEnergy } from "./Unit";

// Clouducate navy, sky and red: checked as distinct for colour-blind readers. Values are always printed in the legend as well.
const SLICES = [
  { key: "protein", label: "Protein", color: "#1A237E", kcalPerGram: 4 },
  { key: "carbs", label: "Carbs", color: "#4FC3F7", kcalPerGram: 4 },
  { key: "fat", label: "Fat", color: "#E53935", kcalPerGram: 9 },
] as const;

const point = (fraction: number) => {
  const angle = fraction * 2 * Math.PI - Math.PI / 2;
  return `${50 + 48 * Math.cos(angle)} ${50 + 48 * Math.sin(angle)}`;
};

export default function MacroPie({ entries }: { entries: LogEntry[] | null }) {
  const { unit, format } = useEnergy();
  const total = totalNutrients(entries ?? []);
  const parts = SLICES.map((s) => ({ ...s, grams: total[s.key], kcal: total[s.key] * s.kcalPerGram }));
  const sum = parts.reduce((n, p) => n + p.kcal, 0);

  let start = 0;
  const slices = parts.map((p) => {
    const share = sum ? p.kcal / sum : 0;
    const slice = { ...p, share, from: start, to: start + share };
    start += share;
    return slice;
  });

  return (
    <section aria-labelledby="macro-heading" className="rounded-2xl border border-stone-200 bg-white p-4">
      <h2 id="macro-heading" className="text-lg font-semibold">
        Calories by macro
      </h2>
      {sum === 0 ? (
        <p className="py-10 text-center text-sm text-stone-500">Add food to see the protein, carbs and fat split.</p>
      ) : (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-6">
          <svg viewBox="0 0 100 100" className="size-44" role="img" aria-label={slices.map((s) => `${s.label} ${Math.round(s.share * 100)}%`).join(", ")}>
            {slices.filter((s) => s.share > 0).map((s) => {
              const title = <title>{`${s.label}: ${round1(s.grams)} g, ${format(s.kcal)} ${unit}`}</title>;
              return s.share > 0.9999 ? (
                <circle key={s.key} cx="50" cy="50" r="48" fill={s.color}>{title}</circle>
              ) : (
                <path
                  key={s.key}
                  d={`M 50 50 L ${point(s.from)} A 48 48 0 ${s.share > 0.5 ? 1 : 0} 1 ${point(s.to)} Z`}
                  fill={s.color}
                  stroke="#fff"
                  strokeWidth="1"
                  className="hover:opacity-80"
                >
                  {title}
                </path>
              );
            })}
          </svg>
          <ul className="space-y-2 text-sm">
            {slices.map((s) => (
              <li key={s.key} className="flex items-center gap-2">
                <span aria-hidden className="size-3 rounded-sm" style={{ background: s.color }} />
                <span className="w-14 font-medium">{s.label}</span>
                <span className="text-stone-600">
                  {Math.round(s.share * 100)}% · {round1(s.grams)} g · {format(s.kcal)} {unit}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {sum > 0 && (
        <p className="mt-3 text-xs text-stone-500">
          Protein and carbs give 4 kcal per gram; fat gives 9.
        </p>
      )}
    </section>
  );
}
