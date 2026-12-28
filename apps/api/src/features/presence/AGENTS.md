# Presence

## Rules

- `getPresenceListData` stays a fixed number of bulk queries: never query per slug inside it. Add a list stat as another bulk query merged by slug.
- Archived presences answer `404 PRESENCE_NOT_FOUND` unless `hasAdminAuth`.
- Never change the canonical JSON or the signed release fields (`buildRelease`) without coordinating with the extension verifier.
- `savePresenceRelease` commits each catalog update and its version history together. `addedAt` applies on the first insert only.
- `POST /sync` validates its whole body first (`presenceSyncBodySchema`) and writes nothing when one entry is invalid. It rejects the whole batch on an alias conflict (`PRESENCE_ALIAS_CONFLICT`).
- Publishing never fails because of release-note generation (`@/shared/changelog.service`): fall back to commit titles, then the category template.
- Aliases are resolved only by the website. API routes use the canonical slug.
- Catalog writes call `refreshPresenceCatalog`: it clears the in-memory list cache and POSTs `FRONTEND_URL/api/revalidate/presences` with `PRESENCE_REVALIDATE_SECRET` so the website library updates without a redeploy.
