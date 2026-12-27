# Caloried plan

## What We Built

- A single-page calorie tracker with a local SQLite database
- Three ways to add food: a list of 39 common foods, a plain-English description, or a photo
- Gemini estimates that you review and adjust before they are saved
- Meal groups, a daily calorie goal, macro breakdown and daily calorie history
- Clouducate branding

## What We Improved

- "Calories left" is now the headline, with a green, yellow and red goal bar
- Header with the app name and date, and a way back to today
- Empty meals show where to add food; phones get a floating "Add food" button
- One red button per view, a shorter meal picker and tidier entry cards
- Confirmation messages, a check before removing, loading placeholders and a retry on failure
- Visible keyboard focus and reduced-motion support

## Roadmap delivered

- Optional password login, rate limits on the AI routes, a privacy notice
- libSQL storage that works with a local file or a hosted database
- Editing logged entries (portions, meal)
- History by macro, meal and food, up to 90 days
- Macro goals and a kcal or kJ choice
- Barcode lookup by number or photo; your own foods and one-tap favourites
- Browser tests in the repository (`npm run test:e2e`)

## Future Roadmap

**Needs you**
- Create the hosted database and deploy to Vercel (`docs/DEPLOY.md`)
- Test on real phones, including camera capture, barcode photos and HEIC photos

**Later ideas**
- Separate accounts for more than one person
- Default meal, weight units, editing your own foods
- Live camera barcode scanning
