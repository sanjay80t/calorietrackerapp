import { goalStatus } from "@/lib/goal";
import { round1, totalNutrients } from "@/lib/nutrition";
import type { LogEntry, Preferences } from "@/lib/types";
import GoalEditor from "./GoalEditor";
import { useEnergy } from "./Unit";

interface Props {
  entries: LogEntry[] | null;
  preferences: Preferences;
  onSaveGoal: (calories: number | null) => Promise<boolean>;
}

const STATUS = {
  under: { bar: "bg-green-400", note: "On track" },
  near: { bar: "bg-yellow-300", note: "Close to your goal" },
  over: { bar: "bg-red-brand", note: "Over your goal" },
};

const MACROS = [
  { key: "protein", label: "Protein", kcalPerGram: 4 },
  { key: "carbs", label: "Carbs", kcalPerGram: 4 },
  { key: "fat", label: "Fat", kcalPerGram: 9 },
] as const;

export default function DailySummary({ entries, preferences, onSaveGoal }: Props) {
  const { unit, format } = useEnergy();
  const goal = preferences.calorieGoal;
  if (!entries) {
    return <div role="status" aria-label="Loading your day" className="h-44 animate-pulse rounded-3xl bg-navy/90" />;
  }
  const total = totalNutrients(entries);
  const eaten = Math.round(total.calories);
  const status = goal === null ? null : goalStatus(eaten, goal);
  const macroKcal = MACROS.reduce((sum, m) => sum + total[m.key] * m.kcalPerGram, 0);
  const headline = goal === null ? eaten : Math.abs(goal - eaten);
  const caption = `${unit} ${goal === null ? "eaten" : eaten > goal ? "over" : "left"}`;

  return (
    <section aria-label="Daily total" className="grid gap-6 rounded-3xl bg-navy p-5 text-white sm:p-7 md:grid-cols-[3fr_2fr]">
      <div>
        <p className="font-heading">
          <span className="text-5xl font-extrabold tabular-nums sm:text-6xl" data-testid="headline-calories">
            {format(headline)}
          </span>{" "}
          <span className="text-lg font-semibold text-sky-brand">{caption}</span>
        </p>
        {goal !== null && status && (
          <>
            <div
              role="progressbar"
              aria-label="Calorie goal"
              aria-valuemin={0}
              aria-valuemax={goal}
              aria-valuenow={Math.min(eaten, goal)}
              aria-valuetext={`${format(eaten)} of ${format(goal)} ${unit}. ${STATUS[status].note}`}
              data-status={status}
              className="mt-4 h-4 overflow-hidden rounded-full bg-white/15"
            >
              <div className={`h-full rounded-full transition-[width] duration-500 ${STATUS[status].bar}`} style={{ width: `${Math.min(100, (eaten / goal) * 100)}%` }} />
            </div>
            <p className="mt-2 flex flex-wrap justify-between gap-x-3 text-sm">
              <span>
                <strong data-testid="total-calories">{format(eaten)}</strong> of {format(goal)} {unit} eaten
              </span>
              {eaten > 0 && <span className="font-semibold">{STATUS[status].note}</span>}
            </p>
          </>
        )}
        {goal === null && <p className="mt-2 mb-3 text-sm">Set a daily goal to see how much you have left.</p>}
        <div className="mt-2">
          <GoalEditor goal={goal} onSave={onSaveGoal} />
        </div>
      </div>
      <dl className="grid grid-cols-3 content-center gap-3 md:grid-cols-1 md:gap-4">
        {MACROS.map((m) => {
          const share = macroKcal ? Math.round((total[m.key] * m.kcalPerGram * 100) / macroKcal) : 0;
          const target = preferences[`${m.key}Goal`];
          const filled = target ? Math.min(100, (total[m.key] * 100) / target) : share;
          return (
            <div key={m.key}>
              <div className="flex flex-col text-sm md:flex-row md:items-baseline md:justify-between">
                <dt className="text-sky-brand">{m.label}</dt>
                <dd>
                  <strong className="tabular-nums">
                    {round1(total[m.key])}
                    {target ? ` / ${target}` : ""} g
                  </strong>
                  <span className="ml-2 hidden w-10 text-right text-xs tabular-nums md:inline-block">{share}%</span>
                </dd>
              </div>
              <div aria-hidden className="mt-1 h-1.5 rounded-full bg-white/15">
                <div className="h-full rounded-full bg-sky-brand transition-[width] duration-500" style={{ width: `${filled}%` }} />
              </div>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
