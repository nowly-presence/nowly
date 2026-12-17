# Public custom activities

## Rules

- `GET /activity-publications/:id` exposes only the opaque id, revision, validated activity and author name and avatar. Missing is 404 `NOT_FOUND`, unpublished 404 `UNPUBLISHED`, outages 503, never absence. Never reveal the owner and never cache.
- Publisher routes require an extension token with the explicit `creator` scope (`sync` alone is rejected) and a linked Discord account. The owner is only `accountOf(c).userId`. The native host's unsigned profile is never authentication.
- POST reserves a server-random id at revision 0 and never overwrites. PUT updates only a matching reserved row, never creates or upserts, so a delayed PUT cannot recreate an erased row. DELETE withdraws with a revision increment and keeps the id.
- The 20-row quota (tombstones included) is checked inside the transaction after locking the owner row. Never replace it with a count outside the transaction.
- The strict schema rejects unknown or private fields, caller-supplied authors, detection URLs, local ids and runtime state. Images: PNG, JPEG, WebP or GIF only (MIME and magic bytes), 1 MiB each, never SVG or HTML. The server never fetches user links.
- Cascade on account erasure and include in the account export.
- Never run migrations against a live database without explicit authorization.
