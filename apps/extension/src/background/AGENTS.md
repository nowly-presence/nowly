# Background (service worker)

## Add a router message

1. `NAME: { payload; response }` in `RouterMessageMap` (`router/contracts.ts`).
2. `handleName: Handler<"NAME">` in the matching `router/handlers/*.handlers.ts` (`extra.handlers.ts` for side-panel-only needs).
3. Register it in `buildHandlerRegistry` (`router/handlers/index.ts`); a missing handler is a compile error.
4. Add it to `preview/mock-router.ts` if the preview needs it.

## Rules

- The worker dies after about 30 s idle: state that must survive (tab presences, active slugs and sessions, muted tabs, site timers, the Discord IPC episode, open editors) lives in `chrome.storage.session`, never in module memory. Multi-key updates are single read-modify-write passes. Installed-presence writes run through the serialized transaction in `storage/presences.store.ts`; keep external downloads and device sync outside it, and never start another installed-presence mutation from inside a transaction.
- Tab choice: the focused tab's presence, else that of the most recently focused tab that had one, and only then the most recently updated: background tabs update constantly and must not take over. Priority mode picks the presence first, then applies the same rule to its tabs. `tabs.onActivated` also fires in unfocused windows, so resolve the focused tab instead of trusting its `tabId`.
- The install queue serializes storage and alarm changes. A drain can run only once at a time and retires just the generations it completed, so requests made during a download stay queued.
- Boot runs once (`bootBackground` memoises its promise); the router returns `true` from `onMessage` while handlers await.
- Re-validate native status with a `PING` on every `GET_NATIVE_STATUS`; retiring a port resets every connection field together. Explicit reconnect and restart wait for a `PONG` from the current port or its disconnect, with a timeout slightly above the host's Discord handshake deadline.
- Discord shows one activity per application. A presence's application comes only from its release metadata (`discordAppId`, signed for catalog presences, taken from the draft for a local creator presence; never from the page script) and an invalid value shows nothing. `managers/broadcast-selection.ts` keeps one activity per application (five at most): the selected one first, a custom activity taking the place of its application. With a host that answers `multiActivity` (`services/host-capabilities.ts`) the list goes as `SET_ACTIVITIES`, selected activity last; older hosts and a lone Nowly activity use `SET_ACTIVITY`. `settings.multiActivity === false` keeps the selected one only.
- The shared `play`, `pause` and `search` icons become CDN addresses at send time (`shared/shared-icons.ts`), except `play` and `pause` under the Nowly application, which has them as assets. Payloads keep the keys: media detection reads them.
- Content rules (`@nowly/shared/content-rules`, `services/content-rules.ts`): an official presence's Discord application is reserved, except for the draft updating that presence, and an adult site runs only under the user's own application (never with a host without multi-activity, which ignores it). They gate custom activities, the creator live test, local runs and local creator presences. A malicious site (malware, phishing, scam) never runs, whatever the application. Both host lists (`GET /safety/hosts/{adult,malicious}`, daily, compared on the device) and the catalog fail open.
- Presence scripts tick about every second and the native host relays messages one at a time, so `postNative` drops a `SET_ACTIVITY` or `SET_ACTIVITIES` identical to the last one (timestamps within 2 s, `services/activity-repeats.ts`). It goes out again after 15 s (a restarted Discord gets it back), a clear, a host `ERROR` or a new port.
- Empty `catch {}` blocks are kept only where the failure is expected and harmless: unregistering a user script that is not registered, disconnecting an already closed native port, the context menu catalog lookup (falls back to opening the store), the announcements `EventSource` (polling covers it). Anything else logs through `addRuntimeLog`.
- Release verification is fail-closed (bundle SHA-256, metadata hash, ECDSA P-256 signature in `services/release-security.ts`); unsigned releases are accepted on canary builds only. A build whose `API_BASE_URL` is the production API verifies against the embedded key alone and never fetches or reads a cached key: a key served by the API is only as trustworthy as the releases it serves. Only builds pointed at another API fetch `/security/public-key`. Rotating the production key therefore needs an extension release that embeds the new key first.
- Presence runtime messages (`runtime/presence-runtime-bridge.ts`) arrive through `window.postMessage`, which any page can call: `isPresenceSender` accepts one only when the sender tab URL matches the URL patterns of that presence (iframe scripts post to `window.top`, so the top page is the sender). Never handle `ACTIVITY_UPDATE`, `CLEAR_ACTIVITY` or `DEBUG` from this source without that check.
- Telemetry (`background/telemetry.ts`) is opt-in and dropped until consent is `true` (canary also needs `developerMode`). Never send device IDs, activity content, slugs or real URLs.
- Runtime logs strip privacy-sensitive keys (`url`, `title`, `query`, `discordId`...) before storing (`runtime-logs.ts`).
- `chrome.sidePanel.open()` must run in the user-gesture turn: never `await` before it.
- `chrome.userScripts` exists only once "Allow user scripts" is on and fires no event: the side panel sends `SYNC_PRESENCE_SCRIPTS` when it sees the status flip. Firefox requests the permission from the onboarding (user gesture).
- The nowly.me web protocol defines its own message names in `@nowly/shared/web-bridge-protocol`. The extension derives the background allowlist in `shared/web-bridge-routing.ts`: `GET_INSTALLED` maps to `GET_PRESENCES` and `GET_DEVICE_INFO` is handled by the content script. Web messages also need an allowlisted sender URL.
- Creator messages (`CREATOR_*`, `router/handlers/creator.handlers.ts`) target the focused tab (`services/focused-tab.ts`) and reach the picker in the content script; a tab loaded before the extension has no content script, so they answer `UNREACHABLE`. `CREATOR_TEST_ACTIVITY` posts straight to the native host and `broadcastActiveTab()` restores the real activity when the test stops (`managers/creator-test.ts`).
- Creator submissions reuse the account token (`services/creator-api.ts`) and need its explicit `creator` scope and a Discord id, like public activities; sign-in goes through `START_ACCOUNT_CONNECT` with `permission: "creator"`.
- Site timers (`preserveSiteTimer`, `services/site-timers.ts`) only transform the broadcast payload; they never store URLs or titles and never sync.

- `TEST_SUBMISSION` comes from `account.nowly.me` only (`ACCOUNT_ORIGIN_MESSAGE_TYPES`, sender checked in the router): it carries a submission id, `activateSubmissionTest` fetches the detail with the extension account token (the API checks the review rights) and stores it as a creator presence with `creator.submissionId`. Never accept a definition or code from the page.
- Version header: `installVersionHeader` (`services/version-header.ts`, first line of `background/index.ts`) wraps the global `fetch` and adds `X-Nowly-Version: <manifest version>` to every request to the API base (default or custom), so the API can adapt its answers to old versions. Never send it elsewhere (CDN, web, Discord). Do not add it by hand in services.
- Version blocks (`services/extension-blocks.ts`, store `extension-blocks.store.ts`, `GET_EXTENSION_BLOCK`): `GET /extension/blocks?version&store` at boot and every 5 minutes (`EXTENSION_BLOCK_ALARM`), sending only the manifest version and `chrome`/`firefox`, same endpoint and size rules as announcements. Fail open: an error or invalid answer never blocks and keeps the known state; only a valid `blocked:false` lifts a block. The state resets when the API base URL or the version changes. Visual only: never stop presence or any other work because of it.

## Account sync (`services/account-sync.ts`)

- Runs are serialized. A push identical to the last synced `base` makes no request, so applying remote values never loops.
- A first sync with conflicting data sets `pendingChoice` and syncs nothing until `RESOLVE_SYNC_CHOICE`.
- `409` merges, applies locally and retries (3 attempts). `401` signs out locally and keeps local data; other errors only set `error`.
- Presences from another device install through `installPresenceFromApi` (same verification as the library) and stay in `pendingPresences` until installed.

## Public activities

- Recipient apply re-fetches the publication from the configured API, rejects another revision or fingerprint, re-checks local content, then writes under `withCustomActivityWrite`, the single queue for save, delete, activation, image refresh and editor registration.
- Keep is a no-op. Replace keeps the local id, clears detection and requires separate activation afterwards. Any open editor blocks replacement: when unsure, block.
- Publishing first reserves a revision-0 row (POST) and durably records its id and original API base before any PUT. Account switch or sign-out never clears references.
- Deletion proceeds only when every known reference matches the current API base and is either proven missing (strict 404 `NOT_FOUND` on the public endpoint, no credentials, no redirects) or withdrawn by owner CAS. `UNPUBLISHED`, outages and malformed answers block, and a blocked deletion mutates nothing. Recorded URLs are never fetched or sent tokens.
- `GET_CUSTOM_ACTIVITY_DELETION_PLAN` is a read-only preflight; it never replaces the final checks.
