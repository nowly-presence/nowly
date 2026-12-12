# Year-end recap

- Yearly and date driven, nothing to update each year: open from 10 December to 31 December (after the Spotify and Discord recaps), counting from 1 January 00:00 to the opening, in local time. Rules and `RECAP_FIRST_YEAR` live in `shared/recap.ts` (tested).
- Counting (`background/services/recap.ts`): one alarm tick per minute, only while a presence of an open tab is sent to a connected Discord. Custom activities are never counted.
- Stored in `chrome.storage.local` (`recap`), current year only. Service slug, name, colour and minutes: never a title or an address, never synced, never sent. No telemetry.
- `settings.recapEnabled` undefined follows the analytics consent; `recap-prompt.tsx` then asks the user to keep it or turn it off.
- The share image is drawn on a canvas (`lib/recap-image.ts`). The CDN fetches rely on the extension host permissions, so the logo is missing in the preview, which has no CORS access.
