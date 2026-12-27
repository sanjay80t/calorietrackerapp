import { expect, test, type Page } from "@playwright/test";

const log = (page: Page) => page.getByRole("region", { name: "Food log" });
const summary = (page: Page) => page.getByRole("region", { name: "Daily total" });
const history = (page: Page) => page.getByRole("region", { name: "History" });

async function open(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Add Banana", exact: true })).toBeEnabled();
}

async function choose(page: Page, meal: string) {
  await page.getByLabel("Meal", { exact: true }).selectOption(meal);
}

test.describe.configure({ mode: "serial" });

test("add, edit and remove a food", async ({ page }) => {
  await open(page);
  await choose(page, "lunch");
  await page.getByRole("button", { name: "Add Banana", exact: true }).click();
  const lunch = page.getByRole("group", { name: "Lunch" });
  await expect(lunch).toContainText("105 kcal");

  await page.getByRole("button", { name: "Edit Banana" }).click();
  await page.getByLabel("Portions of Banana").fill("2");
  await page.getByLabel("Meal for Banana").selectOption("dinner");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("group", { name: "Dinner" })).toContainText("210 kcal");

  await page.reload();
  await expect(page.getByRole("group", { name: "Dinner" })).toContainText("Banana");
  await page.getByRole("button", { name: "Remove Banana" }).click();
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(log(page)).toContainText("Nothing logged yet");
});

test("custom food and favourite", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Create your own food" }).click();
  const form = page.getByRole("form", { name: "Create your own food" });
  await form.getByLabel("Food name").fill("Protein shake");
  await form.getByLabel("Calories (kcal)").fill("180");
  await form.getByLabel("Protein (g)").fill("30");
  await form.getByLabel("Carbs (g)").fill("8");
  await form.getByLabel("Fat (g)").fill("3");
  await form.getByRole("button", { name: "Save food" }).click();
  await page.getByRole("button", { name: "Favourite Protein shake" }).click();
  await page.getByRole("group", { name: "One-tap favourites" }).getByRole("button", { name: "+ Protein shake" }).click();
  await expect(log(page)).toContainText("Protein shake");

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete Protein shake" }).click();
  await expect(page.getByRole("button", { name: "Add Protein shake" })).toHaveCount(0);
  await expect(log(page)).toContainText("Protein shake"); // history keeps its copy
});

test("goals and energy units", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Set a daily goal" }).click();
  await page.getByLabel("Daily goal (kcal)").fill("2000");
  await summary(page).getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("progressbar")).toHaveAttribute("data-status", "under");

  await page.getByRole("button", { name: "Settings" }).click();
  const dialog = page.getByRole("dialog", { name: "Settings" });
  await dialog.getByLabel("Energy unit").selectOption("kJ");
  await dialog.getByLabel("Protein").fill("120");
  await dialog.getByRole("button", { name: "Save settings" }).click();
  await expect(dialog).toBeHidden();
  await expect(summary(page)).toContainText("8,368 kJ");
  await expect(summary(page)).toContainText("30 / 120 g");

  await page.reload();
  await expect(summary(page)).toContainText("8,368 kJ");
  await page.getByRole("button", { name: "Settings" }).click();
  await dialog.getByLabel("Energy unit").selectOption("kcal");
  await dialog.getByRole("button", { name: "Save settings" }).click();
  await expect(summary(page)).toContainText("2,000 kcal");
});

test("history by macro, meal and food", async ({ page }) => {
  await open(page);
  await expect(history(page).getByRole("group", { name: "Top foods" })).toContainText("Protein shake");
  await expect(history(page).getByRole("group", { name: "By meal" })).toContainText("180 kcal");
  await history(page).getByRole("button", { name: "Protein", exact: true }).click();
  await expect(history(page).getByRole("group", { name: "By meal" })).toContainText("30 g");
  await history(page).getByRole("button", { name: "90 days" }).click();
  await expect(history(page)).toContainText("1 of 90");
});

test("AI estimate is reviewed before saving", async ({ page }) => {
  const item = { name: "Test curry", portion: "1 bowl", calories: 300, protein: 10, carbs: 20, fat: 12 };
  await page.route("**/api/estimate/text", (route) =>
    route.fulfill({ json: { items: [item], total: item, confidence: "high", notes: "", model: "fake" } }),
  );
  await open(page);
  await page.getByRole("tab", { name: "Describe" }).click();
  await page.getByLabel("Describe what you ate").fill("curry");
  await page.getByRole("button", { name: "Look up nutrition" }).click();
  await expect(log(page)).not.toContainText("Test curry");
  await page.getByRole("button", { name: /^Add 1 food/ }).click();
  await expect(log(page)).toContainText("Test curry");
});

/** Draws a real EAN-13 barcode so the photo decoder is exercised. */
async function barcodePng(page: Page, code: string) {
  const data = await page.evaluate((digits) => {
    const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
    const R = L.map((p) => [...p].map((b) => (b === "1" ? "0" : "1")).join(""));
    const G = R.map((p) => [...p].reverse().join(""));
    const PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];
    const n = [...digits].map(Number);
    const left = n.slice(1, 7).map((d, i) => (PARITY[n[0]][i] === "L" ? L[d] : G[d])).join("");
    const bars = `101${left}01010${n.slice(7).map((d) => R[d]).join("")}101`;
    const canvas = document.createElement("canvas");
    canvas.width = (bars.length + 20) * 4;
    canvas.height = 200;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#000";
    [...bars].forEach((bit, i) => bit === "1" && context.fillRect((i + 10) * 4, 20, 4, 160));
    return canvas.toDataURL("image/png").split(",")[1];
  }, code);
  return { name: "code.png", mimeType: "image/png", buffer: Buffer.from(data, "base64") };
}

test("barcode from a photo, and by typing", async ({ page }) => {
  const asked: string[] = [];
  await page.route("**/api/barcode/*", (route) => {
    asked.push(route.request().url().split("/").pop()!);
    return route.fulfill({ json: { item: { name: "Test bar", portion: "30 g", calories: 150, protein: 2, carbs: 18, fat: 7 } } });
  });
  await open(page);
  await page.getByRole("tab", { name: "Barcode" }).click();
  await page.getByTestId("barcode-input").setInputFiles(await barcodePng(page, "4006381333931"));
  await expect(page.getByRole("form", { name: "Confirm foods" })).toContainText("Test bar");
  await page.getByRole("button", { name: /^Add 1 food/ }).click();
  await expect(log(page)).toContainText("Test bar");

  await page.getByLabel("Barcode number").fill("96385074");
  await page.getByRole("button", { name: "Find" }).click();
  await expect(page.getByRole("form", { name: "Confirm foods" })).toBeVisible();
  expect(asked).toEqual(["4006381333931", "96385074"]);
});

test("phone layout has no sideways scrolling and an add button", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.request.post("/api/log", {
    data: {
      date: await page.evaluate(() => new Date().toLocaleDateString("en-CA")),
      meal: "lunch",
      source: "text",
      items: [{ name: "Chicken sandwich with cheese, lettuce, tomato and a very long name", portion: "1", servings: 1, calories: 100, protein: 1, carbs: 1, fat: 1 }],
    },
  });
  await open(page);
  await expect(history(page)).toContainText("very long name");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await expect(page.getByRole("button", { name: "+ Add food" })).toBeVisible();
});

test("password protects pages and data, and AI calls are limited", async ({ page, request }) => {
  const base = "http://localhost:3201";
  expect((await request.get(`${base}/api/log?date=2026-01-01`)).status()).toBe(401);
  await page.goto(base);
  await expect(page).toHaveURL(`${base}/login`);
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("isn't right");
  await page.getByLabel("Password").fill("test-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(log(page)).toBeVisible();

  const statuses = [];
  for (let i = 0; i < 3; i++) {
    statuses.push((await page.request.post(`${base}/api/estimate/text`, { data: { description: "egg" } })).status());
  }
  expect(statuses).toEqual([500, 500, 429]); // no API key in tests; the third is limited

  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(`${base}/login`);
  expect((await page.request.get(`${base}/api/preferences`)).status()).toBe(401);
});
