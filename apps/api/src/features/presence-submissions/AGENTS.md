# Presence submissions

Contract with the extension: `apps/extension/docs/presence-creator/README.md`.

## How to

- Change the definition shape: change `creator-schema.ts` and `creator-diff.ts` in `packages/presence-creator` with this feature.
- Change statuses or transitions: go through `@nowly/presence-creator/creator-submission-policy`.
- Add a write: run it in a transaction that locks the submission row, check the named revision (`409 STALE_REVISION`), and lock the target slug when it can open a submission (a row lock cannot stop two drafts racing for a new slug).
- Add a staff action: write it to the admin audit log.

## Never

- Trust client files. Parse with `parseCreatorDefinition`, overwrite the author from the account (from the published definition for an update), regenerate with `buildTextFiles`.
- Let an update change the published name or author.
- Overwrite script files edited by hand (`submission-code-check.ts`), or an existing folder for a new presence. If GitHub cannot be reached, answer `503` and retry.
- Accept a submission for an adult domain, a malicious domain or another official presence's Discord application.
- Trust an image's declared type. Check the bytes, size and dimensions, then re-encode. Each upload attempt owns its R2 keys so cleanup cannot hit a competing attempt.
- Let a reviewer without `manage` review their own submission, or let a non-admin publish.
- Return `ai_calls` from the author-readable detail endpoint, the published bundle or the CDN: only `GET /:id/ai-history` (staff) and the author's own account export expose it.
- Answer `403` for someone else's submission: `404`, so ids do not leak.
- Leave R2 files behind on account deletion, or leave submissions out of the account export.

## Pull request job

- Pending work is a query (`pr_revision` behind `revision`) claimed with a lease (`pr_claimed_at`). Keep it idempotent, no queue.
- A new revision adds a commit on the same branch and reuses the open pull request, never force-pushes. A resubmission with an existing pull request updates it immediately, before publishing again.
- A failure stores `pr_error` and releases the claim.
- User text in the pull request body goes in inline code, so it cannot mention anyone or inject Markdown.
- Translation applies to the pull request only, never to the stored revision. Protect `{name}` tokens, URLs, code and names; fall back to the base text when a translation is missing or its tokens differ.

## External callers

- `POST /published` and `POST /pull-request-closed` are called by the presences repository CI with `CREATOR_WEBHOOK_SECRET`. Changing them needs a change there.
