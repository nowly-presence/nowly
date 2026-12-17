# Background (service worker)

## How to add a router message

1. `NAME: { payload; response }` in `RouterMessageMap` (`router/contracts.ts`).
2. `handleName: Handler<"NAME">` in the matching `router/handlers/*.handlers.ts` (`extra.handlers.ts` for side-panel-only needs).
3. Register it in `buildHandlerRegistry` (`router/handlers/index.ts`).
4. Add it to `preview/mock-router.ts` if the preview needs it.

## Lifecycle

- The worker dies after about 30 s idle: state that must survive lives in `chrome.storage.session`, never in module memory.
- Installed-presence writes go through the transaction in `storage/presences.store.ts`. No downloads or device sync inside it, and no nested mutation.
- Custom activity writes (save, delete, activation, image refresh, editor registration) go through `withCustomActivityWrite`.
- `chrome.sidePanel.open()` must run in the user-gesture turn: never `await` before it.
- `chrome.userScripts` fires no event when enabled: resync with `SYNC_PRESENCE_SCRIPTS`.
- Log failures with `addRuntimeLog`. An empty `catch {}` is allowed only when the failure is expected and harmless.

## Activity

- Tab choice: focused tab, then the most recently focused tab with a presence, then the most recently updated. Resolve the focused tab yourself: `tabs.onActivated` also fires in unfocused windows.
- A presence's Discord application comes only from its release metadata (or the draft for a local creator presence), never from the page script.
- One activity per Discord application, chosen in `managers/broadcast-selection.ts`. Send `SET_ACTIVITIES` only to hosts that answer `multiActivity`.
- Keep the dedup in `postNative`: presence scripts tick every second and the host relays one message at a time.
- Content rules (`services/content-rules.ts`) gate custom activities, the creator live test and local creator runs. Host lists fail open.

## Security

- Release verification is fail-closed. Unsigned releases: canary only. A build on the production API trusts the embedded key only, so rotating that key needs an extension release first.
- Any page can `postMessage` to the runtime bridge: never handle a message from it without `isPresenceSender`.
- Web messages need an allowlisted sender URL and go through `shared/web-bridge-routing.ts`.
- `TEST_SUBMISSION` and `EDIT_SUBMISSION` are accepted from `account.nowly.me` only and carry an id. Never accept a definition or code from the page.
- Telemetry is dropped until consent is `true`. Never send device IDs, activity content, slugs or real URLs.
- Runtime logs strip privacy-sensitive keys (`runtime-logs.ts`).
- `X-Nowly-Version` is added by `services/version-header.ts`, to the API base only. Never add it by hand or send it elsewhere.
- Version blocks are visual and fail open: never stop presences or other work because of one.

## Account sync

- Runs are serialized. Never push when the state equals the last synced `base`.
- A first sync with conflicting data waits for `RESOLVE_SYNC_CHOICE`.
- `401` signs out locally and keeps local data.
- Presences from another device install through `installPresenceFromApi`, same verification as the library.

## Public activities

- Before applying a publication: re-fetch it, check revision and fingerprint, re-check local content. An open editor blocks replacement. When unsure, block.
- Before any publish PUT: reserve the row with POST and durably store its id and API base. Sign-out never clears these references.
- Delete only when every reference is proven missing (strict 404 `NOT_FOUND`) or withdrawn by its owner. Outages and malformed answers block, and a blocked deletion mutates nothing.
- Never fetch a recorded URL or send it a token.
