# 2026-12-27: Gemini nutrition estimates (backend only)

## What was added
- `POST /api/estimate/text`: JSON `{ "description": "..." }`
- `POST /api/estimate/image`: `multipart/form-data` with a file field `image`
- `lib/gemini.ts` (API call), `lib/estimate.ts` (input checks, output parsing)
- `tests/estimate.test.ts`, which fakes Gemini and needs no key or network
- The frontend and the database are unchanged. Estimates are returned, not logged.

## Response

```json
{
  "items": [
    { "name": "White Rice", "portion": "1 cup cooked (158 g)",
      "calories": 205, "protein": 4.2, "carbs": 44.5, "fat": 0.4 }
  ],
  "total": { "calories": 205, "protein": 4.2, "carbs": 44.5, "fat": 0.4 },
  "confidence": "high",
  "notes": "Assumed a standard portion.",
  "model": "gemini-3.5-flash-lite"
}
```

Nutrients are for the whole portion, not per serving. Errors are `{ "error": "..." }`:

| Status | Meaning |
|---|---|
| 400 | Missing or too long description (over 500 characters), or no image |
| 403 | Request came from another website |
| 413 / 415 | Image over 10 MB / not JPEG, PNG, WEBP, HEIC or HEIF |
| 422 | No food recognised |
| 429 | Gemini rate limit |
| 500 | `GEMINI_API_KEY` not set |
| 502 / 504 | Gemini failed or answered badly / took over 30 s |

## Decisions

| Choice | Why | Trade-off |
|---|---|---|
| `gemini-3.5-flash-lite` | `gemini-2.5-flash-lite` returns 404 "no longer available to new users" for this key. No shutdown date announced for 3.5 | Costs more: $0.30 in / $2.50 out per 1M tokens (paid tier, checked 2026-12-27) |
| Not `gemini-3.1-flash-lite` | Cheaper, but scheduled to shut down on 2027-05-07 | |
| `GEMINI_MODEL` env override | Change model without editing code | Another model may need request changes |
| `fetch`, no SDK | One endpoint; no new dependency | We maintain the request shape |
| `generateContent` with a JSON schema | Structured output, tested live. Google's error message recommends the newer Interactions API | May need migrating later |
| Server computes totals | The model's arithmetic is not relied on | |
| Separate text and image routes | Different input types and checks | |
| Image type read from file bytes | The client's label can be wrong | |
| Reject cross-site browser requests | There is no login, and another site could otherwise spend the quota | Not a substitute for authentication |
| Nothing saved | Users should review a guess before logging it | Logging estimates is the next step |

## Verified
Live calls with text, a quantity-based description, a non-food description, a food
display photo and a single-burger photo, plus the 400, 403, 413 and 415 cases.
HEIC/HEIF, WEBP and PNG uploads were not tried against Gemini.

## Things to know
- Estimates are guesses and can differ from the built-in list: two idlis came back as
  78 kcal, the list says 120.
- Photos of large spreads give large totals (a whole turkey was counted as eaten).
- Descriptions and photos are sent to Google. On the free tier Google may use them to
  improve its products; on the paid tier it does not.

## Next step
Connect the frontend: show the estimate, let the user edit it, then log it. This needs
a way to store entries that are not in the built-in list (`/api/log` only accepts food ids).
