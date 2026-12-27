// Server only. SQLite through libSQL: a local file, or a hosted database on serverless.
import { createClient, type InValue, type ResultSet } from "@libsql/client";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { shiftDate } from "./dates.ts";
import type { MealType } from "./meals.ts";
import type { DayTotal, Food, History, LogEntry, NewRow, Preferences } from "./types.ts";

const COLUMNS =
  "id, date, meal, food_id AS foodId, name, serving, servings, calories, protein, carbs, fat";
const SUMS = `SUM(calories * servings) AS calories, SUM(protein * servings) AS protein,
  SUM(carbs * servings) AS carbs, SUM(fat * servings) AS fat`;
const FOOD_COLUMNS = "'custom-' || id AS id, name, serving, calories, protein, carbs, fat";

const GOALS = {
  calorieGoal: "calorie_goal",
  proteinGoal: "protein_goal",
  carbsGoal: "carbs_goal",
  fatGoal: "fat_goal",
} as const;

const rows = <T>(result: ResultSet) =>
  result.rows.map((row) => Object.fromEntries(result.columns.map((c, i) => [c, row[i]])) as T);

const customId = (id: string) => Number(/^custom-(\d+)$/.exec(id)?.[1] ?? 0);

/** `location` is a file path, ":memory:", or a libsql:// / https:// URL. */
export async function createStore(location: string, authToken?: string) {
  const remote = /^(libsql|https?|wss?):/.test(location);
  if (!remote && location !== ":memory:") mkdirSync(dirname(location), { recursive: true });
  const url = remote || location === ":memory:" ? location : `file:${location.replaceAll("\\", "/")}`;
  const db = createClient({ url, authToken });
  const run = (sql: string, args: InValue[] = []) => db.execute({ sql, args });
  const query = async <T>(sql: string, args: InValue[] = []) => rows<T>(await run(sql, args));

  await db.batch(
    [
      `CREATE TABLE IF NOT EXISTS log_entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, food_id TEXT NOT NULL,
        name TEXT NOT NULL, serving TEXT NOT NULL, servings REAL NOT NULL, calories REAL NOT NULL,
        protein REAL NOT NULL, carbs REAL NOT NULL, fat REAL NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, meal TEXT)`,
      "CREATE INDEX IF NOT EXISTS idx_log_entries_date ON log_entries (date)",
      "CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
      `CREATE TABLE IF NOT EXISTS custom_foods (
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, serving TEXT NOT NULL,
        calories REAL NOT NULL, protein REAL NOT NULL, carbs REAL NOT NULL, fat REAL NOT NULL)`,
      "CREATE TABLE IF NOT EXISTS favourites (food_id TEXT PRIMARY KEY)",
      "CREATE TABLE IF NOT EXISTS attempts (kind TEXT NOT NULL, at INTEGER NOT NULL)",
    ],
    "write",
  );
  // Databases created before meals existed gain the column; old rows stay NULL.
  const columns = await query<{ name: string }>("PRAGMA table_info(log_entries)");
  if (!columns.some((c) => c.name === "meal")) await run("ALTER TABLE log_entries ADD COLUMN meal TEXT");

  return {
    list: (date: string) =>
      query<LogEntry>(`SELECT ${COLUMNS} FROM log_entries WHERE date = ? ORDER BY id`, [date]),

    /** Saves all rows or none. */
    async add(date: string, meal: MealType, items: readonly NewRow[]): Promise<LogEntry[]> {
      const results = await db.batch(
        items.map((r) => ({
          sql: `INSERT INTO log_entries
                  (date, meal, food_id, name, serving, servings, calories, protein, carbs, fat)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING ${COLUMNS}`,
          args: [date, meal, r.foodId, r.name, r.serving, r.servings, r.calories, r.protein, r.carbs, r.fat],
        })),
        "write",
      );
      return results.flatMap((result) => rows<LogEntry>(result));
    },

    async update(id: number, servings: number, meal: MealType): Promise<LogEntry | null> {
      const [entry] = await query<LogEntry>(
        `UPDATE log_entries SET servings = ?, meal = ? WHERE id = ? RETURNING ${COLUMNS}`,
        [servings, meal, id],
      );
      return entry ?? null;
    },

    async remove(id: number): Promise<boolean> {
      return (await run("DELETE FROM log_entries WHERE id = ?", [id])).rowsAffected > 0;
    },

    /** Daily totals (empty days are zero), plus totals per meal and the top foods. */
    async history(end: string, days: number): Promise<History> {
      const range = [shiftDate(end, 1 - days), end];
      const where = "FROM log_entries WHERE date BETWEEN ? AND ?";
      const [daily, meals, foods] = await Promise.all([
        query<DayTotal>(`SELECT date, ${SUMS} ${where} GROUP BY date`, range),
        query<History["meals"][number]>(`SELECT meal, ${SUMS} ${where} GROUP BY meal`, range),
        query<History["foods"][number]>(
          `SELECT name, COUNT(*) AS times, ${SUMS} ${where}
           GROUP BY name COLLATE NOCASE ORDER BY calories DESC LIMIT 8`,
          range,
        ),
      ]);
      const byDate = new Map(daily.map((d) => [d.date, d]));
      return {
        days: Array.from({ length: days }, (_, i) => {
          const date = shiftDate(range[0], i);
          return byDate.get(date) ?? { date, calories: 0, protein: 0, carbs: 0, fat: 0 };
        }),
        meals,
        foods,
      };
    },

    async getPreferences(): Promise<Preferences> {
      const saved = new Map(
        (await query<{ key: string; value: string }>("SELECT key, value FROM settings")).map((r) => [r.key, r.value]),
      );
      const goal = (key: string) => (saved.has(key) ? Number(saved.get(key)) : null);
      return {
        calorieGoal: goal(GOALS.calorieGoal),
        proteinGoal: goal(GOALS.proteinGoal),
        carbsGoal: goal(GOALS.carbsGoal),
        fatGoal: goal(GOALS.fatGoal),
        unit: saved.get("energy_unit") === "kJ" ? "kJ" : "kcal",
      };
    },

    /** Only the fields given change; a null goal is cleared. */
    async savePreferences(changes: Partial<Preferences>): Promise<void> {
      const entries: [string, string | null][] = Object.entries(GOALS)
        .filter(([field]) => field in changes)
        .map(([field, key]) => {
          const value = changes[field as keyof typeof GOALS];
          return [key, value == null ? null : String(value)];
        });
      if (changes.unit) entries.push(["energy_unit", changes.unit]);
      if (entries.length === 0) return;
      await db.batch(
        entries.map(([key, value]) =>
          value === null
            ? { sql: "DELETE FROM settings WHERE key = ?", args: [key] }
            : {
                sql: `INSERT INTO settings (key, value) VALUES (?, ?)
                      ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
                args: [key, value],
              },
        ),
        "write",
      );
    },

    customFoods: () => query<Food>(`SELECT ${FOOD_COLUMNS} FROM custom_foods ORDER BY name COLLATE NOCASE`),

    async customFood(id: string): Promise<Food | undefined> {
      return (await query<Food>(`SELECT ${FOOD_COLUMNS} FROM custom_foods WHERE id = ?`, [customId(id)]))[0];
    },

    async addCustomFood(food: Omit<Food, "id">): Promise<Food> {
      const [saved] = await query<Food>(
        `INSERT INTO custom_foods (name, serving, calories, protein, carbs, fat)
         VALUES (?, ?, ?, ?, ?, ?) RETURNING ${FOOD_COLUMNS}`,
        [food.name, food.serving, food.calories, food.protein, food.carbs, food.fat],
      );
      return saved;
    },

    /** Log entries keep their own copy of the values, so history is unaffected. */
    async removeCustomFood(id: string): Promise<boolean> {
      const [deleted] = await db.batch(
        [
          { sql: "DELETE FROM custom_foods WHERE id = ?", args: [customId(id)] },
          { sql: "DELETE FROM favourites WHERE food_id = ?", args: [id] },
        ],
        "write",
      );
      return deleted.rowsAffected > 0;
    },

    async favourites(): Promise<string[]> {
      return (await query<{ food_id: string }>("SELECT food_id FROM favourites")).map((r) => r.food_id);
    },

    async setFavourite(foodId: string, favourite: boolean): Promise<void> {
      await run(
        favourite ? "INSERT OR IGNORE INTO favourites (food_id) VALUES (?)" : "DELETE FROM favourites WHERE food_id = ?",
        [foodId],
      );
    },

    /**
     * Records an attempt unless a limit is reached. One statement, so it also holds
     * when several server instances share a database. Limits are [max, windowMs].
     */
    async takeSlot(kind: string, limits: readonly (readonly [number, number])[], now = Date.now()) {
      const longest = Math.max(...limits.map(([, window]) => window));
      await run("DELETE FROM attempts WHERE kind = ? AND at <= ?", [kind, now - longest]);
      const conditions = limits.map(() => "(SELECT COUNT(*) FROM attempts WHERE kind = ? AND at > ?) < ?");
      const result = await run(
        `INSERT INTO attempts (kind, at) SELECT ?, ? WHERE ${conditions.join(" AND ")}`,
        [kind, now, ...limits.flatMap(([max, window]) => [kind, now - window, max])],
      );
      return result.rowsAffected > 0;
    },

    close: () => db.close(),
  };
}

export type Store = Awaited<ReturnType<typeof createStore>>;

// Reuse one connection across hot reloads in development.
const globalForDb = globalThis as unknown as { store?: Promise<Store> };

export function getStore(): Promise<Store> {
  if (!globalForDb.store) {
    const url = process.env.TURSO_DATABASE_URL;
    if (!url && process.env.VERCEL) {
      return Promise.reject(new Error("Set TURSO_DATABASE_URL: Vercel has no persistent disk"));
    }
    const opening = createStore(
      url || process.env.CALORIED_DB || join(process.cwd(), "data", "calories.db"),
      process.env.TURSO_AUTH_TOKEN,
    );
    // Do not cache a failure, so the next request can try again.
    opening.catch(() => (globalForDb.store = undefined));
    globalForDb.store = opening;
  }
  return globalForDb.store;
}
