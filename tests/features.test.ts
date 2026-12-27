import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { createStore } from "../lib/db.ts";
import { goalStatus } from "../lib/goal.ts";
import { mealForHour } from "../lib/meals.ts";
import { createSession, passwordMatches, validSession } from "../lib/auth.ts";
import { isBarcode, parseProduct } from "../lib/barcode.ts";
import { formatEnergy, toKcal } from "../lib/units.ts";
import { parseCustomFood, parseNewEntry, parsePreferences, parseUpdate } from "../lib/validation.ts";
import { cleanup } from "./helpers.ts";

const item = { name: "Rice", portion: "1 cup", servings: 2, calories: 200, protein: 4, carbs: 45, fat: 1 };
const ai = { date: "2026-12-27", meal: "dinner", source: "photo", items: [item, item] };

test("reviewed AI items are accepted only with bounded values", () => {
  const parsed = parseNewEntry(ai);
  assert.ok(parsed.ok && parsed.rows.length === 2 && parsed.rows[0].foodId === "ai-photo");
  for (const bad of [{ ...ai, source: "x" }, { ...ai, items: [] }, { ...ai, items: [item, { ...item, calories: -1 }] },
    { ...ai, items: [{ ...item, name: " " }] }, { ...ai, items: [{ ...item, fat: "1" }] },
    { ...ai, items: [{ ...item, servings: 0 }] }]) {
    assert.equal(parseNewEntry(bad).ok, false);
  }
});

test("preferences, meal defaults and energy units", () => {
  assert.deepEqual(parsePreferences({ calorieGoal: 2000, unit: "kJ" }), { ok: true, changes: { calorieGoal: 2000, unit: "kJ" } });
  assert.ok(parsePreferences({ proteinGoal: null }).ok);
  for (const bad of [null, { calorieGoal: 499 }, { calorieGoal: 2000.5 }, { fatGoal: 0 }, { carbsGoal: "5" }, { unit: "cal" }]) {
    assert.equal(parsePreferences(bad).ok, false);
  }
  assert.equal(formatEnergy(100, "kJ"), "418");
  assert.equal(Math.round(toKcal(8368, "kJ")), 2000);
  assert.deepEqual([8, 11, 13, 16, 20, 23, 2].map(mealForHour),
    ["breakfast", "brunch", "lunch", "snack", "dinner", "supper", "supper"]);
});

test("an old database is migrated; edits, preferences and history persist", async () => {
  const dir = mkdtempSync(join(tmpdir(), "caloried-"));
  const path = join(dir, "old.db");
  try {
    const old = new DatabaseSync(path);
    old.exec(`CREATE TABLE log_entries (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL,
      food_id TEXT NOT NULL, name TEXT NOT NULL, serving TEXT NOT NULL, servings REAL NOT NULL,
      calories REAL NOT NULL, protein REAL NOT NULL, carbs REAL NOT NULL, fat REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
      INSERT INTO log_entries (date, food_id, name, serving, servings, calories, protein, carbs, fat)
      VALUES ('2026-12-25', 'idli', 'Idli', '2 pieces', 1, 120, 4, 25, 0.5)`);
    old.close();

    const store = await createStore(path);
    assert.equal((await store.list("2026-12-25"))[0].meal, null);
    const parsed = parseNewEntry(ai);
    assert.ok(parsed.ok);
    const [first] = await store.add(parsed.date, parsed.meal, parsed.rows);
    let history = await store.history("2026-12-27", 3);
    assert.deepEqual(history.days.map((d) => d.calories), [120, 0, 800]);
    assert.equal(history.foods[0].times, 2);
    assert.equal(history.meals.find((m) => m.meal === "dinner")?.calories, 800);

    assert.equal((await store.update(first.id, 1, "lunch"))?.meal, "lunch");
    assert.equal(await store.update(999, 1, "lunch"), null);
    history = await store.history("2026-12-27", 1);
    assert.equal(history.days[0].calories, 600);

    await store.savePreferences({ calorieGoal: 1800, proteinGoal: 90, unit: "kJ" });
    await store.savePreferences({ calorieGoal: 2000 });
    store.close();

    const again = await createStore(path);
    assert.deepEqual(await again.getPreferences(), { calorieGoal: 2000, proteinGoal: 90, carbsGoal: null, fatGoal: null, unit: "kJ" });
    await again.savePreferences({ calorieGoal: null });
    assert.equal((await again.getPreferences()).calorieGoal, null);
    again.close();
  } finally {
    cleanup(dir);
  }
});

test("custom foods and favourites; removing a food keeps the log", async () => {
  const store = await createStore(":memory:");
  const parsed = parseCustomFood({ name: " My dosa ", serving: "1", calories: 200, protein: 5, carbs: 30, fat: 6 });
  assert.ok(parsed.ok);
  const food = await store.addCustomFood(parsed.food);
  assert.equal(food.name, "My dosa");
  await store.setFavourite(food.id, true);
  await store.setFavourite(food.id, true);
  assert.deepEqual(await store.favourites(), [food.id]);
  const entry = parseNewEntry({ date: "2026-12-27", meal: "lunch", foodId: food.id, servings: 1 }, () => food);
  assert.ok(entry.ok);
  await store.add(entry.date, entry.meal, entry.rows);
  assert.equal(await store.removeCustomFood(food.id), true);
  assert.deepEqual(await store.favourites(), []);
  assert.equal((await store.list("2026-12-27"))[0].name, "My dosa");
  assert.equal(parseCustomFood({ name: "x", serving: "1", calories: -1, protein: 0, carbs: 0, fat: 0 }).ok, false);
  assert.equal(parseUpdate({ servings: 0, meal: "lunch" }).ok, false);
  store.close();
});

test("rate limits hold per window and per kind", async () => {
  const store = await createStore(":memory:");
  const limits = [[2, 1000], [3, 10_000]] as const;
  const at = (now: number, kind = "ai") => store.takeSlot(kind, limits, now);
  assert.deepEqual([await at(1), await at(2), await at(3)], [true, true, false]);
  assert.equal(await at(3, "login"), true);
  assert.equal(await at(2000), true);
  assert.equal(await at(4000), false); // the longer window is full
  assert.equal(await at(20_000), true);
  store.close();
});

test("sessions expire and cannot be forged", () => {
  const token = createSession("secret", 0);
  assert.ok(validSession(token, "secret", 1000));
  assert.ok(!validSession(token, "other", 1000));
  assert.ok(!validSession(token, "secret", 40 * 24 * 3600 * 1000));
  assert.ok(!validSession(token.replace(/^\d+/, "99999999999999"), "secret", 1000));
  assert.ok(!validSession(undefined, "secret"));
  assert.ok(passwordMatches("a", "a") && !passwordMatches("a", "ab"));
});

test("barcode products use the serving, else 100 g", () => {
  assert.ok(isBarcode("3017620422003") && !isBarcode("12ab5678") && !isBarcode("123"));
  const nutriments = { "energy-kcal_100g": 500, proteins_100g: 6, carbohydrates_100g: 60, fat_100g: 25 };
  assert.deepEqual(parseProduct({ product: { product_name: "Bar", brands: "Acme, X", nutriments } }),
    { name: "Bar (Acme)", portion: "100 g", calories: 500, protein: 6, carbs: 60, fat: 25 });
  const served = parseProduct({ product: { product_name: "Bar", serving_size: "30 g", nutriments: { ...nutriments, "energy-kcal_serving": 150 } } });
  assert.equal(served?.portion, "30 g");
  assert.equal(served?.calories, 150);
  assert.equal(parseProduct({ product: { product_name: "Water", nutriments: {} } }), null);
  assert.equal(parseProduct({ status: 0 }), null);
});
