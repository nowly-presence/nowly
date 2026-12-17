# Redeem codes

## Rules

- Never store the code: only its HMAC (`REDEEM_CODE_SECRET`). Without the secret, create and redeem answer `503 REDEEM_UNAVAILABLE`.
- The clear code is returned once, by the create response only. Never log it, never put it or its hash in an audit entry or list.
- Every refusal (unknown, expired, not started, exhausted, disabled, already used) is the same `400 INVALID_CODE`.
- Redeem hashes first, then runs one transaction: conditional `used_count` increment, insert into `redeem_code_uses` (a conflict rolls everything back), then grant.
- Keep the rate limits and the lockout after repeated failures (`429 RATE_LIMITED`).
- Grants reuse `cosmetic_claims` on a hidden closed offer `redeem-<itemId>`. Skip retired items; owned items are not claimed again (`alreadyOwned`).
- Normalisation and the alphabet are in `@nowly/shared/redeem-codes`.
- Admin routes need `manage` or `API_SECRET_KEY`, validate item ids (`400 UNKNOWN_ITEM`) and are audited as `redeem-code.*`. Deleting a code keeps granted claims.
