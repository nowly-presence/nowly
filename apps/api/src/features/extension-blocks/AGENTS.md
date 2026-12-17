# Extension blocks

Visual only and bypassable. Only versions >= `EXTENSION_BLOCK_MIN_VERSION` (2.6.3) can react.

## Rules

- Rules live in `@nowly/shared/extension-blocks` (`parseExtensionVersion`, `blockMatches`). A block needs at least one of `versions` or `below`.
- Public `GET /extension/blocks` stays unauthenticated, rate limited, with a strict query (`400 INVALID_QUERY`). It answers only `{ blocked, message }`: never the list, ids, notes or authors. An unparsable version or no database means `blocked: false`.
- Admin routes need `manage` or `API_SECRET_KEY` and are audited as `extension-block.*`.
- English message required. Missing locales are translated unless `translate` is false; a failure leaves English only.
- A block reaching versions before 2.6.3 is saved with `warning: { code: "LEGACY_VERSIONS_CANNOT_REACT" }`, never refused.

## Never

Read or store an account, token, cookie, device id or IP here. The client sends only its version and store.
