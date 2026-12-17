# Presence reports

The webhook route `POST /presences/:slug/report` stays for old extension builds.

## Rules

- Reporter routes read the key from `x-reporter-key` (32 to 128 characters). A report that is not the caller's answers `404`, never `403`.
- Internal notes never leave `loadMessages(..., "reporter")`: the filter lives in the service. Keep its test.
- Staff views never carry `secret_hash`, `reporter_id`, `device_id` or the key. An anonymous reporter shows as `Anonyme` (`reporterLabelOf`).
- A staff message with `statusTo` writes the message, status marker and audit entry in one locked transaction. Sending `choices` moves the thread to `info_requested`.
- `closed` rejects writes. Reporter answers move `info_requested` and `fixed` back to `in_progress`.
- Run `POST /presence-reports/close-stale` (`CREATOR_WEBHOOK_SECRET`) at least daily.
- Attachments: check magic bytes and `sharp` metadata, re-encode, upload only after the ownership check, delete uploads on failure, delete files with their thread. `503 STORAGE_UNAVAILABLE` without R2.
- Account export includes public messages only. Account deletion erases threads with their files.
