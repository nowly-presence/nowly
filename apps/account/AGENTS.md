# Account space (account.nowly.me)

Private, `noindex` app. It only calls the API and has no database access.

## Rules

- Routes under `app/[locale]/(secure)/*` need a session. The layout guard only avoids rendering for anonymous visitors: the API re-checks session and role on every call.
- `app/[locale]/connect` is public and handles its own sign-in. `?permission=admin` is refused for accounts without a role.
- Account tabs live in `features/shell/lib/account-tabs.ts`, filtered by capability. API clients live in `features/account/lib`.
- Strings live in `packages/locales/messages/account` (11 locales).
- The public page handle is created by the API, never typed by the user.

## Security

- Headers and CSP are in `next.config.ts`: `connect-src` allows only the API origin, `frame-ancestors` stays `'none'`.
- The session cookie is Better Auth's, shared on `.nowly.me`. The API trusts this origin through `ACCOUNT_URL`.
- Submission text and creator definitions are user input: render as plain text, never as HTML. Links come only from the API.
- Destructive actions keep `window.confirm` (delete account, unlink device, publish).

## Env

`NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_BASE_URL`, `NEXT_PUBLIC_SUBMISSION_IMAGES_ORIGIN` (CSP image source for submission images).

## Dev

`pnpm --filter @nowly/account dev` (http://localhost:3003, bind `localhost`). Checks: `npx tsc --noEmit`, `npx eslint .`, `next build`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
