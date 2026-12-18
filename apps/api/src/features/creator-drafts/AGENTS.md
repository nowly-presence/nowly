# Creator drafts

- `/me/creator-drafts` routes need an extension token with the `creator` scope.
- Last writer wins on the draft's own `updatedAt` (stale writes get 409 `DRAFT_CONFLICT`). Deletion writes a tombstone row so older edits cannot revive a draft.
- Limits: 20 live drafts, 3 MB per draft. Rows cascade with the user.
