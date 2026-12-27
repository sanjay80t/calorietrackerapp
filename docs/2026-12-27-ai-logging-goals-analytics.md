# 2026-12-27: AI logging in the UI, meals, goal and analytics

## What changed
- Three ways to add food, as tabs: **Quick add**, **Describe** (text) and **Photo** (take or upload)
- AI results are listed for review: untick foods or change portions, then add
- Photo preview, loading spinners, plain-language error messages, "Try again" for photos
- Meal for every new entry: breakfast, brunch, lunch, snack, dinner, supper.
  The default follows the time of day. The log is grouped by meal.
- Daily calorie goal with progress bar
- Pie chart of the day's calories from protein, carbs and fat
- Daily calories chart (7, 14 or 30 days) with goal line, averages and a table view
- One retry when Gemini answers 503 (high demand), which happened during testing

## API and database
- `POST /api/log` now requires `meal` and returns `{ entries }` (was `{ entry }`).
  It accepts `{ foodId, servings }` or `{ source: "text" | "photo", items: [...] }`,
  saved all together or not at all.
- New: `GET`/`PUT /api/goal`, `GET /api/stats?end=YYYY-MM-DD&days=N`
- `log_entries` gains a `meal` column, added automatically. Older rows have none and
  show under "Other". New `settings` table holds the goal.
- `CALORIED_DB` sets another database file, for testing without touching real data

## Decisions

| Choice | Why | Trade-off |
|---|---|---|
| Review before saving, for text as well as photos | Estimates can be badly wrong | One extra click |
| Edit portions, not individual nutrients | Covers the usual error with one field | Wrong nutrient values can only be excluded |
| Client sends reviewed AI values | They are not in the food list to look up | The server can only check ranges |
| AI entry: `serving` is the estimated portion, `servings` the multiplier | Same maths as list foods | |
| `food_id` of `ai-text` / `ai-photo` | Marks estimates without another column | |
| Added "snack" to the requested meals | Food between meals needs a home | |
| Photos shrunk to 1600 px JPEG in the browser | Faster and cheaper | HEIC the browser can't decode is sent as is, with no preview |
| Charts drawn with SVG and CSS | No charting dependency | More of our own code |
| Averages count only days with entries | Unlogged days are not zero-calorie days | |
| One goal, applied to all days | Simple | No goal history |

## Verified
In a browser against a throwaway database, with real Gemini calls: all three ways to add,
review and discard, non-food text, a bad file, a simulated outage, persistence after
reload, goal, both charts, and a 375 px wide screen. Not tried: a real phone camera,
and PNG, WEBP or HEIC photos.
