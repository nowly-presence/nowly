# Account (extension sign-in only)

`/extension/connect` stays for extension builds that only trust the `nowly.me` origin. From extension 2.6.0 (`GET_DIAGNOSTIC`, `extensionVersion`) the page hands over to `account.nowly.me/connect` with `location.replace` (never a permanent redirect, query kept). Remove this folder once every supported extension build opens `account.nowly.me/connect`.

- no Better Auth client, API calls with `credentials: "include"` through `lib/account-api.ts`, `?permission=creator` never auto-connects, the extension works without an account.
- Admin scope (`?permission=admin`) exists only in `apps/account`.
