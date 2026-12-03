# Extension blocks

Version blocker: staff flag extension versions with a major problem, and those clients show a full-screen "blocked, update" screen. Purely visual and bypassable. Only versions >= 2.6.3 carry the client code (`EXTENSION_BLOCK_MIN_VERSION`); older ones cannot react.

## Model

- `extension_blocks`: `status` (`active` or `lifted`), `versions` (exact, jsonb), `below` (every version strictly lower), `store` (`chrome`, `firefox` or null for both), `message` (per locale, `en` required), `note` (staff only), `created_by`. A block needs at least one of `versions` or `below`.
- Rules live in `@nowly/shared/extension-blocks` (`parseExtensionVersion`: 1 to 4 numeric parts, missing parts are 0; `blockMatches`, pure, active only).

## Rules

- Public `GET /extension/blocks?version=&store=`: no auth, strict query (unknown parameter or bad store is `400 INVALID_QUERY`), rate limited, `Cache-Control: public, max-age=60`. Answers only `{ blocked, message }`: never the list, ids, notes or authors. An unparsable version or a missing database answers `blocked: false` (fail open). The newest matching block wins.
- Admin `/admin/extension-blocks` (`GET /`, `POST /`, `PATCH /:id` full replace of the editable fields, `POST /:id/lift`, `POST /:id/reactivate`, `DELETE /:id`): `manage` capability or the `API_SECRET_KEY` bearer. Audited as `extension-block.create|update|lift|delete` (re-activation is an `update`).
- Messages: English required, the other locales are filled by the translation helper when missing and `translate` is not false; a failure leaves English only.
- A block reaching versions before 2.6.3 is saved with `warning: { code: "LEGACY_VERSIONS_CANNOT_REACT", message }` in the admin response, never refused.

## Privacy

The client sends only its version and store. No account, token, cookie, device id or IP is read or stored by this feature.
