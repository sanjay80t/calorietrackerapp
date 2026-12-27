import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { isDateKey, shiftDate } from "../lib/dates.ts";
import { createStore } from "../lib/db.ts";
import { cleanup } from "./helpers.ts";
import { FOODS, findFood, searchFoods } from "../lib/foods.ts";
import { totalNutrients } from "../lib/nutrition.ts";
import { parseNewEntry } from "../lib/validation.ts";

test("food list has 20+ unique foods, including the requested ones", () => {
  assert.ok(FOODS.length >= 20);
  assert.equal(new Set(FOODS.map((f) => f.id)).size, FOODS.length);
  for (const name of ["chicken", "rice", "egg", "banana", "idli", "burger", "dal rice", "sushi", "fried rice"]) {
    assert.ok(searchFoods(name).length > 0, name);
  }
});

test("search ignores case and word order", () => {
  assert.equal(searchFoods("RICE fried")[0].name, "Fried Rice");
  assert.equal(searchFoods("zzz").length, 0);
});

test("dates are validated and shifted across boundaries", () => {
  assert.ok(isDateKey("2028-02-29"));
  assert.ok(!isDateKey("2026-02-29"));
  assert.ok(!isDateKey("26-1-1"));
  assert.equal(shiftDate("2026-12-31", 1), "2027-01-01");
  assert.equal(shiftDate("2026-03-01", -1), "2026-02-28");
});

test("bad input is rejected", () => {
  const good = { date: "2026-12-26", meal: "lunch", foodId: "idli", servings: 1 };
  assert.ok(parseNewEntry(good).ok);
  for (const bad of [null, { ...good, date: "x" }, { ...good, foodId: "nope" },
    { ...good, servings: 0 }, { ...good, servings: 21 }, { ...good, servings: "2" },
    { ...good, servings: NaN }, { ...good, meal: "elevenses" }, { ...good, meal: undefined }]) {
    assert.equal(parseNewEntry(bad).ok, false);
  }
});

test("log persists after reopening the database, totals scale, and delete works", async () => {
  const dir = mkdtempSync(join(tmpdir(), "caloried-"));
  const path = join(dir, "test.db");
  try {
    const first = await createStore(path);
    const { id, ...idli } = findFood("idli")!;
    const [entry] = await first.add("2026-12-26", "breakfast", [{ ...idli, foodId: id, servings: 2 }]);
    first.close();

    const second = await createStore(path);
    assert.deepEqual(await second.list("2026-12-26"), [entry]);
    assert.deepEqual(await second.list("2026-12-25"), []);
    assert.equal(totalNutrients(await second.list("2026-12-26")).calories, 240);
    assert.equal(await second.remove(entry.id), true);
    assert.equal(await second.remove(entry.id), false);
    second.close();
  } finally {
    cleanup(dir);
  }
});
