# Cosmetics

Package format and client rules: `apps/extension/src/features/cosmetic-stage/AGENTS.md`.

## How to

- Add a claim condition: a schema entry plus one branch in `claimOffer`.
- Add a manifest key: check that extensions already released accept it. Versions before 2.6.3 get the `legacy` copy without `variants`, selected from `X-Nowly-Version`.
- Test dates locally: `COSMETICS_NOW` (ignored in production).
- Test storage locally: without R2 and outside production, set `COSMETICS_LOCAL_DIR`.

## Never

- Derive a storage path without its random part: it keeps unreleased files unguessable.
- Replace a released package in place. Not released (`isReleased`): same version, new key, hash and signature. Released: `version + 1`.
- Reveal anything about a reward before a successful claim, or list drafts, retired items, keys without an item or `staff` keys.
- Trust a client date. Dates come from the server clock (`offerState`); the client sends only its UTC offset, clamped.
- Delete a claimed key: close it (`status: closed`). Changing its item takes nothing back.
- Store an anonymous claim without `COSMETIC_RECEIPT_SECRET`.
- Add an admin route without the `cosmetics` capability (or `API_SECRET_KEY`) and an audit entry.
- Leave claims out of the account export or erasure.
