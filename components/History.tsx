"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatDate } from "@/lib/dates";
import { mealLabel, MEALS } from "@/lib/meals";
import type { DayTotal, History as HistoryData } from "@/lib/types";
import { formatEnergy, fromKcal } from "@/lib/units";
import { ErrorMessage, Spinner } from "./Feedback";
import { useEnergy } from "./Unit";

const RANGES = [7, 14, 30, 90] as const;
const METRICS = [
  ["calories", "Energy"],
  ["protein", "Protein"],
  ["carbs", "Carbs"],
  ["fat", "Fat"],
] as const;
const shortDate = (key: string) => `${Number(key.slice(8))}/${Number(key.slice(5, 7))}`;

interface Props {
  end: string;
  goal: number | null;
  version: number; // changes whenever the log does
  onSelect: (date: string) => void;
}

export default function History({ end, goal: calorieGoal, version, onSelect }: Props) {
  const { unit } = useEnergy();
  const [metric, setMetric] = useState<(typeof METRICS)[number][0]>("calories");
  const [range, setRange] = useState<(typeof RANGES)[number]>(7);
  const [data, setData] = useState<HistoryData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<DayTotal | null>(null);
  const days = data?.days ?? null;

  useEffect(() => {
    const controller = new AbortController();
    setError(null);
    setActive(null);
    api<HistoryData>(`/api/stats?end=${end}&days=${range}`, { signal: controller.signal })
      .then(setData)
      .catch((e: Error) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => controller.abort();
  }, [end, range, version]);

  const isEnergy = metric === "calories";
  const suffix = isEnergy ? unit : "g";
  // Charted values are in the displayed unit, so the axis shows round numbers.
  const shown = (value: number) => (isEnergy ? fromKcal(value, unit) : value);
  const goal = isEnergy && calorieGoal ? shown(calorieGoal) : null;
  const text = (value: number) => `${isEnergy ? formatEnergy(value, unit) : Math.round(value)} ${suffix}`;

  const logged = days?.filter((d) => d.calories > 0) ?? [];
  const average = logged.length ? logged.reduce((n, d) => n + d[metric], 0) / logged.length : 0;
  const onTarget = calorieGoal ? logged.filter((d) => Math.round(d.calories) <= calorieGoal).length : 0;
  const step = isEnergy ? (unit === "kJ" ? 2000 : 500) : 50;
  const top = Math.ceil(Math.max(step, goal ?? 0, ...(days ?? []).map((d) => shown(d[metric]))) / step) * step;
  const percent = (value: number) => `${(value / top) * 100}%`;
  const describe = (d: DayTotal) => `${formatDate(d.date)}: ${text(d[metric])}`;

  const stats = [
    ["Daily average", logged.length ? text(average) : "–"],
    ["Days logged", `${logged.length} of ${range}`],
    ["Within goal", calorieGoal ? `${onTarget} of ${logged.length}` : "No goal set"],
  ];
  const meals = [...MEALS, null].flatMap((meal) => data?.meals.filter((m) => m.meal === meal) ?? []);
  const groups = [
    ["By meal", meals.map((m) => ({ name: m.meal ? mealLabel(m.meal) : "Other", value: m[metric] }))],
    ["Top foods", [...(data?.foods ?? [])].sort((a, b) => b[metric] - a[metric]).map((f) => ({ name: `${f.name} ×${f.times}`, value: f[metric] }))],
  ] as const;

  return (
    <section aria-labelledby="trend-heading" className="rounded-2xl border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="trend-heading" className="text-lg font-semibold">
          History
        </h2>
        <div role="group" aria-label="Chart range" className="flex flex-wrap gap-1">
          {RANGES.map((r) => (
            <button key={r} aria-pressed={range === r} onClick={() => setRange(r)} className="rounded-lg border border-stone-300 px-2 py-1 text-xs aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-white">
              {r} days
            </button>
          ))}
        </div>
      </div>
      <div role="group" aria-label="What to chart" className="mt-2 flex gap-1">
        {METRICS.map(([key, label]) => (
          <button key={key} aria-pressed={metric === key} onClick={() => setMetric(key)} className="rounded-full border border-stone-300 px-3 py-1 text-xs aria-pressed:border-navy aria-pressed:bg-navy aria-pressed:text-white">
            {label}
          </button>
        ))}
      </div>
      {error && <div className="mt-3"><ErrorMessage>{error}</ErrorMessage></div>}
      {!days && !error && <Spinner label="Loading your history…" />}
      {days && (
        <>
          <dl className="mt-3 grid grid-cols-3 gap-2">
            {stats.map(([label, value]) => (
              <div key={label} className="rounded-lg bg-stone-100 px-3 py-2">
                <dt className="text-xs text-stone-500">{label}</dt>
                <dd className="text-sm font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 min-h-10 text-sm text-stone-600" aria-live="polite">
            {active ? describe(active) : goal === null ? "Select a bar to open that day." : "Red bars went over your goal. Select a bar to open that day."}
          </p>
          <div className="mt-4 flex gap-2">
            <div aria-hidden className="flex h-44 flex-col justify-between text-right text-xs tabular-nums text-stone-500">
              <span className="-translate-y-1/2">{top}</span>
              <span>{top / 2}</span>
              <span className="translate-y-1/2">0</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="relative h-44 border-b border-stone-400">
                <div aria-hidden className="absolute inset-x-0 top-0 border-t border-stone-200" />
                <div aria-hidden className="absolute inset-x-0 top-1/2 border-t border-stone-200" />
                <div className={`relative flex h-full items-end ${range > 30 ? "gap-px" : "gap-0.5"}`}>
                  {days.map((d) => (
                    <button
                      key={d.date}
                      type="button"
                      aria-label={describe(d)}
                      onClick={() => onSelect(d.date)}
                      onMouseEnter={() => setActive(d)}
                      onMouseLeave={() => setActive(null)}
                      onFocus={() => setActive(d)}
                      onBlur={() => setActive(null)}
                      className="group flex h-full flex-1 items-end justify-center"
                    >
                      <span className={`w-full max-w-6 rounded-t group-hover:opacity-75 ${goal !== null && Math.round(shown(d[metric])) > Math.round(goal) ? "bg-red-brand" : "bg-navy"}`} style={{ height: percent(shown(d[metric])) }} />
                    </button>
                  ))}
                </div>
                {goal !== null && (
                  <div className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-stone-600" style={{ bottom: percent(goal) }}>
                    <span className="absolute right-0 bottom-0.5 rounded bg-white/90 px-1 text-xs text-stone-600">Goal {Math.round(goal)}</span>
                  </div>
                )}
              </div>
              <div aria-hidden className="mt-1 flex justify-between text-xs text-stone-500">
                <span>{shortDate(days[0].date)}</span>
                <span>{shortDate(days[Math.floor(days.length / 2)].date)}</span>
                <span>{shortDate(days[days.length - 1].date)}</span>
              </div>
            </div>
          </div>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-stone-600">Show as table</summary>
            <table className="mt-2 w-full text-left tabular-nums">
              <thead>
                <tr className="text-xs text-stone-500">
                  <th>Day</th><th>{unit}</th><th>Protein</th><th>Carbs</th><th>Fat</th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.date} className="border-t border-stone-100">
                    <td>{shortDate(d.date)}</td>
                    <td>{formatEnergy(d.calories, unit)}</td>
                    <td>{Math.round(d.protein)} g</td>
                    <td>{Math.round(d.carbs)} g</td>
                    <td>{Math.round(d.fat)} g</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
          {groups.map(([title, rows]) => (
            <div key={title} role="group" aria-label={title} className="mt-4">
              <h3 className="text-sm font-bold">{title}</h3>
              {rows.length === 0 && <p className="text-sm text-stone-500">Nothing logged in this period.</p>}
              <ul className="mt-1 space-y-1.5">
                {rows.map((row) => (
                  <li key={row.name} className="text-xs">
                    <div className="flex justify-between gap-3">
                      <span className="truncate">{row.name}</span>
                      <span className="whitespace-nowrap tabular-nums text-stone-600">{text(row.value)}</span>
                    </div>
                    <div aria-hidden className="mt-0.5 h-1.5 rounded-full bg-stone-100">
                      <div className="h-full rounded-full bg-navy" style={{ width: `${(row.value * 100) / Math.max(1, ...rows.map((r) => r.value))}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
