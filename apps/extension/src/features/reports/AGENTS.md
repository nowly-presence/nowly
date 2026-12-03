# Report conversations

Chat attached to each presence report (API contract: `apps/api/src/features/presence-reports/AGENTS.md`).

- The reporter key (`reporterKey` in `chrome.storage.local`, `background/storage/reports.store.ts`) identifies the device on every request through the `x-reporter-key` header. The account token is added when signed in so the thread follows the account. Losing the key loses access to account-less threads.
- The UI only talks to the background through `REPORT_CREATE`, `REPORT_LIST`, `REPORT_THREAD`, `REPORT_REPLY` and `REPORT_SET_CLOSED` (`background/router/handlers/reports.handlers.ts`). Lists and threads poll every `REPORT_POLL_MS`.
- Creation lives in `features/presence/presence-report-sheet.tsx` (identity and notification choices, pseudo only when the account has a linked Discord). The "Open conversations" section is in `features/activity/reports-section.tsx`; the thread screen is the `report` route.
- Chat building blocks (`message`, `marker`, `questionnaire`, `prompt-input`) are in `components/shared/chat/` so the team side can reuse them. A pending `info_request` renders as a questionnaire until a reporter message answers it (`answerTo`).
- Images: the prompt input attaches up to 2 PNG or JPEG files (4 MB) sent as data URLs in `REPORT_REPLY`; messages render them as links to the CDN URL.
- Notifications: `notifications` is an optional permission, requested from the report sheet click when the reporter picks "notify" (denied means `notify` is stored as false). An alarm (`report-updates`, 5 minutes, `background/services/report-notifications.ts`) reads `GET /presence-reports/updates?since=` and notifies when the team wrote or the status became fixed; a click opens the panel on the conversation through `reportId` in the pending sidepanel nav. Titles come from `_locales` (`reportNotifyReplyTitle`, `reportNotifyFixedTitle`). Icon badge is not implemented.

## Team side

- The extension has no staff screens: moderators handle reports only on `account.nowly.me/moderation/reports` (see `apps/account/features/staff/AGENTS.md`). The extension only lets the reporter write, answer questionnaires (`choices`) and close or reopen their own reports.
- Messages are right-aligned when `authorName` equals the signed-in account name; the reporter shows as the label chosen at creation or "Anonymous". Internal notes are dashed and tagged.
