# Caloried

A single-page calorie tracker. Add food from a list (built-in or your own), by describing it,
from a photo (both estimated by Gemini) or by barcode (Open Food Facts), tagged by meal. Shows
daily totals, calorie and macro goals, a macro pie chart and history. One user; an optional
password. Data is in SQLite: a local file, or a hosted libSQL database.

## Run it

Requires Node.js 24 or newer. Settings are listed in `.env.example`.

    npm install
    npm run dev        # http://localhost:3000

Other commands:

    npm test           # unit and persistence tests (node:test)
    npm run test:e2e   # builds, then browser tests (needs Chrome, or set PW_CHANNEL=msedge)
    npm run typecheck
    npm run build      # production build
    npm start          # serve the production build

## Tech stack

- Next.js (App Router) and React
- TypeScript (strict)
- Tailwind CSS v4
- SQLite through `@libsql/client` (async); `@zxing/browser` to read barcodes; Playwright
- Gemini API (`gemini-3.5-flash-lite`) called with `fetch`, no SDK

## Folder structure

    proxy.ts                   password gate (Next 16's name for middleware)
    app/
      page.tsx, layout.tsx, globals.css, login/, privacy/
      api/log, api/log/[id]        GET, POST; PATCH, DELETE
      api/preferences              GET, PUT goals and energy unit
      api/foods, api/foods/[id]    your own foods
      api/favourites               PUT a star on or off
      api/stats                    GET history: days, meals, top foods
      api/barcode/[code]           GET a product from Open Food Facts
      api/estimate/text, image     POST for an AI estimate
      api/login, api/logout
    components/
      CalorieTracker.tsx       page layout, state and API calls
      Header.tsx, Settings.tsx, Unit.tsx (energy unit context)
      DailySummary.tsx, GoalEditor.tsx
      AddFoodPanel.tsx         meal picker and four tabs
      FoodSearch.tsx, CustomFoodForm.tsx, DescribeMeal.tsx, PhotoMeal.tsx, BarcodeMeal.tsx
      EstimateReview.tsx       confirm results before saving
      FoodLog.tsx              meal groups, editing, remove confirmation
      MacroPie.tsx, History.tsx, Feedback.tsx
    lib/
      db.ts                    store, schema and migration (server only)
      auth.ts, limits.ts       session cookie; rate limits
      validation.ts, estimate.ts, barcode.ts   input and response checks
      gemini.ts                Gemini call (server only)
      foods.ts, units.ts, goal.ts, meals.ts, client.ts, http.ts, nutrition.ts, dates.ts, types.ts
    tests/*.test.ts, e2e/*.spec.ts, playwright.config.ts
    docs/                      decision logs; DEPLOY.md
    AGENTS.md                  written by next dev (Next.js notes for coding agents)
    data/calories.db           created on first use, git-ignored

## Conventions

- Dates are `YYYY-MM-DD` strings in the browser's local time. Do not use `toISOString()` for days.
- Nutrient values are per serving; multiply by `servings` when displaying or totalling.
- Log entries copy the food's values, so editing `foods.ts` does not rewrite history.
- List foods are looked up by id on the server. Nutrient values from the client are accepted only
  for reviewed items (AI, barcode) and your own foods, and each is range checked.
- Energy is stored in kcal. kJ is a display choice: convert with `lib/units.ts`.
- AI and barcode results are never saved without the user confirming them.
- New entries need a meal (`lib/meals.ts`); rows from before meals have `NULL`.
- Store methods are async: get the store with `await getStore()`.
- Schema changes go in `createStore` and must migrate existing databases.
- To test without touching real data, set `CALORIED_DB` to another file.
- Imports inside `lib/` use `.ts` extensions so tests run directly in Node.
- `.env` holds secrets (`GEMINI_API_KEY`, `APP_PASSWORD`, `TURSO_AUTH_TOKEN`).
  Never commit them or expose them to the client.
- AI, barcode and login routes call `limit()` from `lib/limits.ts`.
- On Vercel the app refuses to run without `APP_PASSWORD` and `TURSO_DATABASE_URL`.
- Uploads stay under 4 MB, because Vercel refuses bodies over 4.5 MB.
- `GEMINI_MODEL` optionally overrides the model.
- AI estimate nutrients are for the whole portion; once logged, that portion is one serving.

## AI estimate API

    curl -H "Content-Type: application/json" -d '{"description":"2 idlis and sambar"}' http://localhost:3000/api/estimate/text
    curl -F "image=@meal.jpg" http://localhost:3000/api/estimate/image

Both return `{ items, total, confidence, notes, model }` and save nothing.
Status codes and decisions: `docs/2026-12-27-gemini-estimates.md`.
Login, hosting, editing, history, barcodes and tests: `docs/2026-12-27-roadmap.md`.

## UI rules

- One red button per view: the main action. Repeated row actions are navy outline.
- Goal bar: green below 85% of the goal, yellow up to 100%, red above. Always paired with text.
- Breakfast, lunch, snack and dinner always show; brunch, supper and "Other" only with entries.
- Every data view has loading, empty and error states.
- Removing an entry asks for confirmation on the card.

## Brand (Clouducate)

- Colours are tokens in `app/globals.css`: `navy`, `sky-brand`, `red-brand`. No sky text on white.
- Montserrat headings, Open Sans body. Calls to action: red, white bold, at least 19px.
- Speak to the reader as "you", in short sentences. Tagline, quoted exactly:
  "Elevating Minds, Empowering Futures in the Cloud and Beyond"

## Limits

- Nutrition values are approximate typical portions, not a verified database.
- AI estimates are guesses. Descriptions and photos are sent to Google.
- One password and one shared log; not multi-user.
- Not tested: a real hosted database, a Vercel deployment, real phones, HEIC photos.

## Next Steps

1. **Deploy** (needs your accounts): follow `docs/DEPLOY.md`.
2. **Test on real phones**: camera, barcode scanning and HEIC photos.
3. **Later ideas:** separate accounts, default meal, weight units, editing your own foods.

See `PLAN.md` for the longer roadmap.
