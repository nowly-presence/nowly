# Custom activity

## How to

- Add a template: id in `CUSTOM_ACTIVITY_TEMPLATE_IDS`, entry in `CUSTOM_ACTIVITY_TEMPLATES`, `custom.template.<id>.{name,details,state}` in every locale. Keep an even count. Saved activities using removed templates must stay valid.
- Add a field: `CustomActivity` (`shared/types/custom-activity.ts`), `emptyCustomActivityDraft`, `validateCustomActivity`, `buildCustomPresence`, the matching `custom-activity-*-section.tsx` and `preview/preview-fixtures.ts`.
- Change an icon drawing: edit `@nowly/shared/activity-icons` (shared with the web route) and bump `ACTIVITY_ICON_RENDER_VERSION`.
- Check in a real build: set `chrome.storage.local.sidepanelActiveView` to `custom`. Complete legal and onboarding through the UI in a disposable profile, never bypass consent in a personal one.

## Rules

- Local only, never account-synced. Only uploaded images reach the API, re-checked in the background (magic bytes, size).
- No activation or upload while legal confirmations are pending.
- One active activity at a time; it wins over tab presences.
- `startTime` is always sent. A countdown adds `endTime`.
- Export uses the saved activity and excludes local ids, dates, active state and CDN URLs. Imports are fresh and inactive.

## Public links

- Publish from the saved activity read in the background, never the React draft. It needs the `creator` grant: a sync token is not enough.
- Never connect, publish, withdraw or delete automatically. A revision conflict never auto-retries.
- Deleting a published activity: withdrawal first, then a separate delete confirmation. Offline or unresolved states stay blocked.
- Installing a public activity strips detection and never activates the copy.
- A missing permission is a neutral state with one Connect action, not an error.
