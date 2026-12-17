# Admin

The server decides everything: the extension and nowly.me only display what the API grants.

## Rules

- Roles and capabilities live in `@nowly/shared/roles`. Publishing is admin only. `capabilitiesOf` returns nothing for an unknown role: never default to a privilege.
- Guard admin routes with `requireCapability(capability)`. It re-reads `users.role` on every request: never trust a role from a token, cookie, local flag or body. Extension tokens also need the `admin` scope; a site session does not.
- The `admin` scope is minted only for roles with capabilities. `setUserRole` revokes the user's `admin` tokens in the same transaction.
- `API_SECRET_KEY` is for CI and scripts only (`requireSecretOrCapability`, `actorKind: "secret"`).
- Every admin write calls `recordAdminAction(tx, actor, entry)` in the same transaction. Add new actions to `AuditAction`. Never put activity content, tokens or emails in `details`.
- Audit rows keep `actor_id` null when the actor erases their account, and appear in the account export.
- A user cannot change their own role. First admin: `pnpm --filter @nowly/api role:set <user id or email> admin`.
- Deleting a presence does not touch the presences repository: remove its folder there too, or a later publication brings it back.
- Locking creator code clears `creator_presences.published_commit`; unlocking stores the current base commit (`503 REPOSITORY_UNAVAILABLE` without GitHub).
