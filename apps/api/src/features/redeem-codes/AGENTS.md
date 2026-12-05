# Redeem codes

A signed-in user types a code in the extension locker and unlocks one or several cosmetic items. Staff create the codes.

## Model

- `redeem_codes`: `code_hash` (unique, HMAC-SHA256 of the normalised code keyed by `REDEEM_CODE_SECRET`), `hint` (last 4 characters, staff list only), `label`, `max_uses` (null is unlimited), `used_count`, `starts_at`, `expires_at`, `disabled_at`, `created_by`. The code itself is never stored. `fingerprint` (12 hex characters of its SHA-256, `redeemFingerprint`) is kept for codes created from now on: it is what the statistics hold for a redeemed code, and the staff list copies it. Older codes have none (null): use the fingerprint card.
- `redeem_code_items` (code, item): what a code grants, a pack is several rows. `redeem_code_uses` (code, user), primary key on both: one use per account.
- Normalisation (`@nowly/shared/redeem-codes`): uppercase, spaces and dashes removed. Generated codes are 16 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, shown as `XXXX-XXXX-XXXX-XXXX`, returned in clear once, by the create response only. A staff-supplied code needs 8 to 64 characters of `A-Z0-9` after normalisation.
- Without `REDEEM_CODE_SECRET`, creating and redeeming answer `503 REDEEM_UNAVAILABLE`.

## Redeem

- `POST /cosmetics/redeem` `{ code }`: extension token with `sync` scope or site session. Hash first, then one transaction: conditional `UPDATE ... SET used_count = used_count + 1` (not disabled, under `max_uses`, inside the window), insert into `redeem_code_uses` (conflict rolls everything back), then grant the items.
- Every refusal (unknown, expired, not started, exhausted, disabled, already used) is the same `400 { error: "INVALID_CODE" }`. Keep it that way, and never log the code.
- Rate limits (in memory, per instance): 30 attempts per 10 minutes per IP, 10 per 10 minutes per account, and an account is locked for the rest of the window after 5 failures in a row (`429 RATE_LIMITED`, `Retry-After`). A success clears the failures.
- Grants reuse `cosmetic_claims`: a claim per item on a hidden closed offer `redeem-<itemId>` (claims need an offer key). Those offers never show in public lists nor in `GET /admin/cosmetics/offers`. An item the account already owns (any key) is not claimed again and comes back with `alreadyOwned: true`. Retired items are skipped.

## Admin

`/admin/redeem-codes` (`manage` capability or the `API_SECRET_KEY` bearer): `GET /` (usage counts, never the hash), `POST /`, `PATCH /:id` (label, maxUses, startsAt, expiresAt, itemIds, disabled; disabling is audited as `redeem-code.disable`), `DELETE /:id` (granted claims stay). Every item id must exist (`400 UNKNOWN_ITEM`). Audited as `redeem-code.create|update|disable|delete`, never with the code or hash.
