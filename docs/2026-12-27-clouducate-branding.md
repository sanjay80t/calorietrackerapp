# 2026-12-27: Clouducate branding

## What changed
- Header reads "Caloried by Clouducate"; footer carries the tagline
- Brand colours: Deep Navy `#1A237E`, Sky Blue `#4FC3F7`, Red `#E53935` on white
- Montserrat for headings, Open Sans for body text (`next/font`, served by the app)
- Red call-to-action buttons with 19px bold white labels
- Navy tab icon, friendlier empty-state and photo copy

## Decisions
- Sky Blue is used for accents and for text on navy only; on white it is unreadable.
- The pie chart uses navy, sky and red. They stay distinct for colour-blind readers; the
  legend prints every value because sky is faint on white.
- The app keeps the name Caloried. No logo file was supplied, so the name is set as text.
- Building now needs internet access to download the two fonts.
