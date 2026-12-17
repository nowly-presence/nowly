# Report conversations

API contract: `apps/api/src/features/presence-reports/AGENTS.md`.

## Rules

- The UI talks to the background only through `REPORT_*` messages (`background/router/handlers/reports.handlers.ts`).
- Every request carries `x-reporter-key` (`reporterKey` in `chrome.storage.local`); the account token is added when signed in. Losing the key loses access to account-less threads.
- Chat blocks live in `components/shared/chat/`.
- Images: up to 2 PNG or JPEG files (4 MB), sent as data URLs.
- `notifications` is an optional permission, requested from the click that picks "notify". Denied means `notify` is stored false.
- Never add staff screens here: moderators use `account.nowly.me/moderation/reports`.
