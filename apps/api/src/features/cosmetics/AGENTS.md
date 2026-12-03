# Cosmetics

Downloadable cosmetics and the offer keys that give them. Engine and package format: `apps/extension/src/features/cosmetic-stage/AGENTS.md`.

## Model

- `cosmetic_items`: one row per package id (`slug`), the latest version only. Each upload writes a new `package.json` (`{ manifest, files }`, validated by `@nowly/shared/cosmetic-packages`) to `cosmetics/<category>/<YYYY_MM_DD>_<slug>-<12 hex>/package.json` and signs `canonicalJson(cosmeticSignedPayload(...))` with `PRESENCE_SIGNING_PRIVATE_KEY`. The random part keeps unreleased files unguessable: never derive a path without it.
- Released rule (server only, `isReleased`): an item is `released` with at least one claim, or when `itemStatus` (staff keys ignored, retirement ignored) is `public` or `ended`. Re-uploading a slug that is not released replaces the package in place: same id and version, new storage key, new sha256 and signature, old object deleted, audit `cosmetic.update` with `inPlace: true`. A released item gets `version + 1` (`inPlace: false`). The upload response carries `inPlace`, admin items carry `released`. Staff testers may hold an in-place package cached under the same version.
- Legacy copy: extensions before 2.6.3 reject a manifest with `variants` (strict schema). An upload with variants also writes a second package without them (`legacy` jsonb column: storage key, sha256, size, signature, same id, version and `signedAt`). `clientVersion` (`client-version.ts`, mounted inside `cosmeticsRoutes` and `redeemRoutes`) reads `X-Nowly-Version`; a missing, invalid or lower than 2.6.3 header makes `publicItem` return the legacy copy. Admin routes always see the full package. Raise `VARIANTS_MIN_VERSION` only if a later manifest key breaks 2.6.3.
- `cosmetic_offers`: a key (`avent-2026-01`) names a button, never a reward. `kind` is `button` (claimed by a button that knows its key), `gift` (offered on opening, listed by `/cosmetics/current`) or `decor` (shown to everyone during its dates, never claimed). Changing the item of a claimed key takes nothing back.
- `cosmetic_claims`: unique per account and key. An anonymous claim is stored without a user and its id is the receipt id; importing a receipt moves it to the first account that sends it.

## Rules

- Dates come from the server clock (`offerState`, `@nowly/shared/cosmetic-offers`). A key whose `time_zone` is `local` (the default) opens at each user's midnight: the extension sends its UTC offset (`offset` query, `utcOffset` in the claim), clamped to UTC−12..UTC+14, so a faked zone opens a day at most 14 hours before UTC midnight. Another `time_zone` is a fixed IANA zone. The client never sends a date: strict bodies refuse anything else. `COSMETICS_NOW` fakes the clock outside production, for local checks only.
- Nothing about a reward leaves the API before a successful claim: `/cosmetics/offers` returns states only, `/cosmetics/current` returns gift titles and the decors already showing. Drafts, retired items, keys without an item and `staff` keys stay invisible.
- Conditions: `signedIn`, `staff` (role with the `cosmetics` capability, used by "Test in my extension"), `claimedPrefix` (an account claim or a genuine receipt whose key starts with the prefix). A new condition is a schema entry plus one branch in `claimOffer`.
- Receipts are `base64url(canonicalJson).base64url(HMAC-SHA256)` with `COSMETIC_RECEIPT_SECRET`. Without the secret, anonymous claims still return the item but no receipt and store nothing.
- A claimed key cannot be deleted: close it (`status: closed`). Claims are in `exportAccountData` and erased with the account.
- Admin routes (`/admin/cosmetics/*`) need the `cosmetics` capability or the `API_SECRET_KEY` bearer (the kit's `pnpm cosmetic publish`) and are audited (`cosmetic.*`, `cosmetic-offer.*`).

## Storage and local checks

- Production writes to the CDN bucket (`R2_BUCKET`, `R2_*` credentials) under `cosmetics/`, served from `R2_PUBLIC_URL` (`https://cdn.nowly.me/cosmetics/...`).
- Without R2 and outside production, `COSMETICS_LOCAL_DIR` stores packages on disk and `/cosmetics/local/*` serves them.
