# 2026-12-27: Design polish (Ralph Loop, three rounds)

## How it was run
The Ralph Loop plugin fed the same brief back three times. Each round reviewed the running
app in a browser at desktop and phone widths against sample data in a throwaway database.
The `frontend-design` skill supplied the design principles the screenshots were judged by.
It is written guidance, not an automated checker: the verdicts below are Claude's own.

## Round 1: layout and hierarchy
Found: remaining calories in small print, a red button on every food row, no date, one-colour
goal bar, no guidance on an empty day, the log buried on phones.
Changed: new header, "kcal left" headline, three-colour bar, compact quick-add list, meal
picker as a drop-down, empty meal slots, floating add button, toasts, remove confirmation.

## Round 2: flows and states
Found: tall entry cards, repeated red links, a floating button over the add panel, two red
buttons on the Photo tab, a long confirm label, the success message covering a card, a
misleading chart message while loading.
Changed: each of these.

## Round 3: check and finish
Verified goal colours, AI review, photo reset, loading, keyboard order and no sideways
scrolling. Found a blank column when the log fails to load; the error and "Try again" now
sit there.

## Decisions

| Choice | Why |
|---|---|
| Keep the Clouducate palette and fonts | Already chosen; green and yellow used only for goal status |
| Keep all six meals | Brunch and supper were asked for earlier |
| Navy outline for row "Add" buttons | 39 red buttons hid the main action. A departure from "red for CTAs" |
| Keep both macro bars and pie | Bars give today's grams at a glance; the pie was requested earlier |
| Confirm in place instead of undo | No delayed deletes that a closed tab could lose |

## Not verified
Real phone hardware, screen readers, and browsers other than the one used for testing.
