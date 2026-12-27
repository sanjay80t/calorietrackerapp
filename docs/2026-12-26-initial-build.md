# 2026-12-26: Initial build

## What was built
- Single-page calorie tracker: daily totals, food log, search with quick add, day navigation
- 39 built-in foods with serving size, calories, protein, carbs and fat
- SQLite persistence behind a small API
- Tests for the food list, search, dates, validation and persistence

## Decisions

| Choice | Why | Trade-off |
|---|---|---|
| `node:sqlite` | A real database file with no native build step or extra package | Needs Node 24+ |
| No ORM | One table and three queries | Schema changes are manual |
| Food list in code | Small, typed, easy to review | Adding a food means editing code |
| Copy nutrients into each entry | History stays accurate if the list changes | Some duplicated data |
| API routes, not Server Actions | Plain HTTP that is easy to test and reuse | A bit more client code |
| Client decides the date | "Today" follows the user's time zone | Totals appear after a short load |
| Server validates and looks up foods | Bad input cannot reach the database | Only listed foods can be logged |
| Listen on localhost only | There is no login | Not reachable from a phone on the same network |

## Not included
Custom foods, goals, editing entries, charts and any Gemini features.
The `.env` key is unused for now.
