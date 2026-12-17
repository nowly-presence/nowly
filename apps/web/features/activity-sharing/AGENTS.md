# Shared activity page

## Rules

- Opening the page never installs, updates, activates or writes anything. Only an explicit recipient action does.
- Keep the preview in sync with the extension's `buildCustomPresence` and `LiveCard`. Show embedded images directly and external images as plain no-referrer images, never through the server or the Next image proxy.
- Exactly one recipient action in the frame footer. Keep and replace choices live in the update dialog; opening or cancelling it writes nothing.

## Bridge

- Send only `{ id, revision, fingerprint }` for status and `{ choice, localFingerprint }` for apply. Never add an activity object, URL, token or native profile.
- `postMessage` targets the exact page origin; listeners require that origin and `event.source === window`. The extension re-fetches and verifies the publication itself.
- Replace requires the reviewed fingerprint and revision. A changed publication needs a new review, never a silent retry.

## Local verification

Point `NEXT_PUBLIC_API_BASE_URL` at a disposable fixture returning a strict `ActivityPublication`. A fixture proves the preview only; install evidence needs the built extension. Never use personal sessions or real credentials for captures.
