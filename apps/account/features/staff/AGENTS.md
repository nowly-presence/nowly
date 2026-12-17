# Staff area

## How to

- Add a page: a folder here, a route under `app/[locale]/(staff)/moderation/`, and an entry with its capability in `shell/navigation.ts`. API calls shared by pages go in `api.ts`. File and component names never repeat "staff".
- Add text: `staff` messages in all 11 locales.
- Add an audited action: add its label as `audit-<action with dots replaced by dashes>` in the `staff` messages.

## Rules

- The API decides rights, statuses and dates. This UI only displays them; never compute access or offer dates from the browser.
- Destructive actions (delete, lift, end, publish a new version of a released cosmetic) ask for confirmation.
- A generated redeem code is shown once, from the create response. Its fingerprint is computed in the browser: never send the code.
- Cosmetic previews are the package's `preview.png`. Do not build a mock of the extension.

## Never

- Send code or a definition to the extension. "Test in my extension" and "Edit in my extension" send a submission id only; the extension fetches it with the moderator's own token.
