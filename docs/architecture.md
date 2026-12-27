# Calorie tracker: architecture plan

## Stack
- Next.js (App Router), TypeScript, Tailwind CSS
- SQLite file at `data/calories.db` as the local database
- Single page, no login, no accounts

## Components
- `DailySummary`: calorie total and protein, carbs, fat for the selected day
- `FoodSearch`: search box over the built-in food list, with quick add
- `FoodLog`: the day's entries, with remove
- `CalorieTracker`: holds state and calls the API

## Data
- `Food`: id, name, serving size, calories, protein, carbs, fat (30+ items in code)
- `log_entries`: id, date, food id, name, serving, servings, calories, protein, carbs, fat, created_at
- Entries copy the food's values, so later edits to the list don't change history

## API
- `GET /api/log?date=YYYY-MM-DD`, `POST /api/log`, `DELETE /api/log/[id]`

## UI flow
1. Open the page and see today's total and log
2. Search or browse foods, choose servings, add
3. The total updates; remove mistakes; step to other days

## Finish
- Tests, production build, browser check
- `CLAUDE.md`, `docs/2026-12-26-initial-build.md`, then `npm run dev` on port 3000
