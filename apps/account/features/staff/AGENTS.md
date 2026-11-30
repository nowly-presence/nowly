# Staff area

Moderation and administration UI at `/moderation/*`, in the `(staff)` route group with its own sidebar shell (`shell/moderation-shell.tsx`), separate from the account navbar. The layout redirects anonymous users to `/sign-in` and users without any capability to `/profile`.

- Sidebar entries and their capability live in `shell/navigation.ts` (overview and review: `review`, presences: `publish`, users and audit: `manage`, announcements: `announce`, cosmetics: `cosmetics`). Add a page there and under `app/[locale]/(staff)/moderation/`.
- Review board: kanban by submission status with a column selector (default Submitted, Changes requested, Approved) and a peek panel with quick request-changes and reject. The full review is `/moderation/review/[id]`: five checklist sections (identity, images, texts, pages, domains), sections marked "To fix" are sent as field comments with the verdict.
- Users page is a rights matrix built from `ROLE_CAPABILITIES`; the staff list comes from `GET /admin/users/staff`. Audit events carry `actorName` from the API.
- Audit labels are keyed `audit-<action with dots replaced by dashes>` in the `staff` messages.
- Authors still use `/creations/[id]` for their own submissions.
- One folder per page (`overview`, `review`, `presences`, `users`, `announcements`, `audit`, `cosmetics`) plus `shell` (sidebar and `navigation.ts`) and `api.ts` (shared API calls). File and component names never repeat "staff": the folder already says it.
- Cosmetics (`/moderation/cosmetics`): one list of cosmetics, each with its status (`itemStatus`) and how people get it. "Create" opens a three-step wizard (type, package and texts, how to get it); clicking a row opens its sheet to change how people get it, publish, end it or remove it. Groups and series are written in the manifests of the cosmetics kit and published with `pnpm cosmetic publish`. Dates are checked by the API clock, never this page.
- Previews are the package's `preview.png`, a real capture of the extension made by `pnpm cosmetic preview`; there is no mock panel.
