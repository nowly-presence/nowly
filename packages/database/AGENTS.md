# Database

Drizzle schema, client and migrations. PostgreSQL only.

## How to

- Add a table: `src/schema/<domain>/<table>.ts` (one table per file), re-exported by the domain `index.ts` and `src/schema/index.ts`.
- Change the schema: edit it, run `pnpm --filter @nowly/database generate`, review the SQL (no `DROP`, no type change that rewrites data without a plan), commit both.

## Rules

- Never edit a migration that has shipped.
- Tables come from Prisma: keep every existing table, column, index and key name (`users_email_key`). A rename is a destructive migration in production.
- Timestamps: `timestamp(..., { withTimezone: true, precision: 6 })`. `Announcement` is the exception (camelCase, `timestamp(3)` without time zone): keep the server in UTC.
- Foreign keys are named with `foreignKey(...)`, `onUpdate("cascade")` and an explicit `onDelete`.
- `_prisma_migrations` stays in production and is ignored.
- Never run a migration against a live database without explicit authorization. Back up first (`pg_dump`).
