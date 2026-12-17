# Year-end recap

## Rules

- Date driven, nothing to update each year. Dates and `RECAP_FIRST_YEAR` live in the recap rules.
- Count (`background/services/recap.ts`) only while a presence of an open tab is sent to a connected Discord. Never count custom activities.
- Store only service slug, name, colour and minutes, current year, in `chrome.storage.local`. Never a title or an address, never sync, never send, no telemetry.
- `settings.recapEnabled` undefined follows the analytics consent; `recap-prompt.tsx` then asks the user.
- The share image is drawn on a canvas (`lib/recap-image.ts`). The preview has no CORS access, so the logo is missing there.
