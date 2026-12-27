"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatDate, toDateKey } from "@/lib/dates";
import { mealForHour, mealLabel, type MealType } from "@/lib/meals";
import type { Food, LogEntry, Preferences } from "@/lib/types";
import AddFoodPanel from "./AddFoodPanel";
import type { NewFood } from "./CustomFoodForm";
import DailySummary from "./DailySummary";
import type { ReviewedItem } from "./EstimateReview";
import { ErrorMessage, primaryButton, secondaryButton } from "./Feedback";
import FoodLog from "./FoodLog";
import type { OwnFoods } from "./FoodSearch";
import Header from "./Header";
import History from "./History";
import MacroPie from "./MacroPie";
import Settings from "./Settings";
import { UnitContext } from "./Unit";

const NO_PREFERENCES: Preferences & { signedIn: boolean } = {
  calorieGoal: null, proteinGoal: null, carbsGoal: null, fatGoal: null, unit: "kcal", signedIn: false,
};

interface Day {
  date: string;
  entries: LogEntry[];
}

export default function CalorieTracker() {
  // Unknown until mounted: "today" depends on the browser's time zone.
  const [date, setDate] = useState<string | null>(null);
  const [day, setDay] = useState<Day | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [meal, setMeal] = useState<MealType>("breakfast");
  const [preferences, setPreferences] = useState(NO_PREFERENCES);
  const [foods, setFoods] = useState<OwnFoods>({ custom: [], favourites: [] });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [loaded, setLoaded] = useState(false); // preferences have arrived
  const [version, setVersion] = useState(0); // bumps when the log changes, to refresh charts
  const [notice, setNotice] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0); // bumps to reload after a failure
  const [panelInView, setPanelInView] = useState(false); // hides the floating button

  useEffect(() => {
    const panel = document.getElementById("add-food");
    if (!panel) return;
    const observer = new IntersectionObserver(([entry]) => setPanelInView(entry.isIntersecting), {
      rootMargin: "0px 0px -35% 0px",
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const now = new Date();
    setDate(toDateKey(now));
    setMeal(mealForHour(now.getHours()));
  }, []);

  useEffect(() => {
    api<typeof NO_PREFERENCES>("/api/preferences")
      .then((p) => {
        setPreferences(p);
        setLoaded(true);
      })
      .catch((e: Error) => setError(`Could not load your settings. ${e.message}`));
    api<OwnFoods>("/api/foods")
      .then(setFoods)
      .catch((e: Error) => setError(`Could not load your foods. ${e.message}`));
  }, [attempt]);

  useEffect(() => {
    if (!date) return;
    const controller = new AbortController();
    setError(null);
    api<{ entries: LogEntry[] }>(`/api/log?date=${date}`, { signal: controller.signal })
      .then(({ entries }) => setDay({ date, entries }))
      .catch((e: Error) => {
        if (e.name !== "AbortError") setError(`Could not load the log. ${e.message}`);
      });
    return () => controller.abort();
  }, [date, attempt]);

  const json = (method: string, body: unknown): RequestInit => ({
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  async function save(body: object): Promise<boolean> {
    if (!date) return false;
    setError(null);
    try {
      const { entries } = await api<{ entries: LogEntry[] }>("/api/log", json("POST", { ...body, date, meal }));
      setDay((d) => {
        if (!d || d.date !== entries[0].date) return d;
        const fresh = entries.filter((e) => !d.entries.some((old) => old.id === e.id));
        return { ...d, entries: [...d.entries, ...fresh] };
      });
      setVersion((v) => v + 1);
      const what = entries.length === 1 ? entries[0].name : `${entries.length} foods`;
      setNotice(`Added ${what} to ${mealLabel(meal).toLowerCase()}`);
      return true;
    } catch (e) {
      setError(`Could not add the food. ${(e as Error).message}`);
      return false;
    }
  }

  const addFood = (foodId: string, servings: number) => save({ foodId, servings });
  const addItems = (source: "text" | "photo" | "barcode", items: ReviewedItem[]) => save({ source, items });

  /** Runs a change, reporting a failure in the page. */
  async function attemptTo(what: string, action: () => Promise<void>): Promise<boolean> {
    setError(null);
    try {
      await action();
      return true;
    } catch (e) {
      setError(`Could not ${what}. ${(e as Error).message}`);
      return false;
    }
  }

  const editEntry = (entry: LogEntry, servings: number, next: MealType) =>
    attemptTo("save the change", async () => {
      const { entry: saved } = await api<{ entry: LogEntry }>(`/api/log/${entry.id}`, json("PATCH", { servings, meal: next }));
      setDay((d) => d && { ...d, entries: d.entries.map((e) => (e.id === saved.id ? saved : e)) });
      setVersion((v) => v + 1);
      setNotice(`Updated ${saved.name}`);
    });

  const savePreferences = (changes: Partial<Preferences>) =>
    attemptTo("save your settings", async () => {
      setPreferences(await api<typeof NO_PREFERENCES>("/api/preferences", json("PUT", changes)));
    });

  const reloadFoods = async () => setFoods(await api<OwnFoods>("/api/foods"));
  const favourite = (foodId: string, on: boolean) =>
    attemptTo("update favourites", async () => {
      await api("/api/favourites", json("PUT", { foodId, favourite: on }));
      await reloadFoods();
    });
  const createFood = (food: NewFood) =>
    attemptTo("save the food", async () => {
      await api("/api/foods", json("POST", food));
      await reloadFoods();
      setNotice(`Saved ${food.name}`);
    });
  const deleteFood = (food: Food) => {
    if (!window.confirm(`Delete ${food.name} from your foods? Past entries are kept.`)) return;
    attemptTo("delete the food", async () => {
      await api(`/api/foods/${food.id}`, { method: "DELETE" });
      await reloadFoods();
    });
  };

  async function removeEntry({ id, name }: LogEntry) {
    setError(null);
    try {
      await api(`/api/log/${id}`, { method: "DELETE" });
      setDay((d) => d && { ...d, entries: d.entries.filter((e) => e.id !== id) });
      setVersion((v) => v + 1);
      setNotice(`Removed ${name}`);
    } catch (e) {
      setError(`Could not remove the entry. ${(e as Error).message}`);
    }
  }

  const today = date ? toDateKey(new Date()) : null;
  // Never show one day's entries under another day's heading.
  const entries = day && day.date === date ? day.entries : null;
  const dayLabel = !date ? "" : date === today ? "Today" : formatDate(date);

  function addTo(next: MealType) {
    setMeal(next);
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("add-food")?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "nearest" });
    document.getElementById("add-heading")?.focus({ preventScroll: true });
  }

  return (
    <UnitContext.Provider value={preferences.unit}>
      <Header date={date} today={today} onChange={setDate} onSettings={() => (loaded ? setSettingsOpen(true) : setAttempt((n) => n + 1))} />
      <Settings
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        preferences={preferences}
        signedIn={preferences.signedIn}
        onSave={savePreferences}
      />
      <main className="mx-auto max-w-5xl px-4 py-5 pb-24 md:pb-8">
        {error && entries && (
          <div className="mb-4">
            <ErrorMessage>{error}</ErrorMessage>
          </div>
        )}

        {(entries || !error) && <DailySummary
          entries={entries}
          preferences={preferences}
          onSaveGoal={(calorieGoal) => savePreferences({ calorieGoal })}
        />}

        <div className="mt-6 grid grid-cols-1 items-start gap-6 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div className="min-w-0">
            {!entries && error ? (
              // The failure is shown where the food would have been.
              <div className="space-y-3 rounded-2xl border border-stone-200 p-5">
                <ErrorMessage>{error}</ErrorMessage>
                <button type="button" className={secondaryButton} onClick={() => setAttempt((n) => n + 1)}>
                  Try again
                </button>
              </div>
            ) : (
              <FoodLog entries={entries} onRemove={removeEntry} onAddTo={addTo} onEdit={editEntry} />
            )}
          </div>
          <div className="min-w-0 md:sticky md:top-4">
            <AddFoodPanel
              meal={meal}
              onMealChange={setMeal}
              dayLabel={dayLabel}
              disabled={!entries}
              quickAdd={{ ...foods, onAdd: addFood, onFavourite: favourite, onCreate: createFood, onDelete: deleteFood }}
              onAddItems={addItems}
            />
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 items-start gap-6 md:grid-cols-2">
          {entries && <MacroPie entries={entries} />}
          {date && <History end={date} goal={preferences.calorieGoal} version={version} onSelect={setDate} />}
        </div>

        <footer className="mt-10 border-t-2 border-sky-brand pt-4 text-center text-sm text-navy">
          <p className="font-heading font-bold">Clouducate</p>
          <p>Elevating Minds, Empowering Futures in the Cloud and Beyond</p>
          <p className="mt-2">
            <a href="/privacy" className="text-red-brand underline">Privacy</a>
          </p>
        </footer>
      </main>
      <button
        type="button"
        onClick={() => addTo(meal)}
        className={`${primaryButton} fixed inset-x-4 bottom-3 z-10 h-12 shadow-lg md:hidden ${panelInView ? "hidden" : ""}`}
      >
        + Add food
      </button>
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-20 flex justify-center px-4">
        {notice && <p className="rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white shadow-lg">{notice}</p>}
      </div>
    </UnitContext.Provider>
  );
}
