# Local PostgreSQL Setup

Requirements: Docker Compose, Node.js 22, npm, and PostgreSQL 16 (the included Compose service provides PostgreSQL).

## Environment

Copy `.env.example` to `.env`. Keep credentials local and do not commit `.env`.

```env
PORT=3000
HOST=127.0.0.1
APP_URL=http://localhost:3000
DATA_SOURCE=postgres
DATABASE_URL=postgresql://user_store_user:<local-password>@localhost:5432/user_store_db?schema=public
TEST_DATABASE_URL=postgresql://user_store_user:<local-password>@localhost:5432/user_store_test_db?schema=public
```

`DATABASE_URL` must be a PostgreSQL URL with a host and database name. `DATA_SOURCE=static` explicitly selects the local static preview and creates no database pool; it is not accepted in production. Production requires `DATA_SOURCE=postgres` and a valid `DATABASE_URL`. No database connection failure silently changes the application to static mode.

## Start and migrate

```bash
docker compose up -d
npm ci
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
npm run dev
```

Prisma Client generation needs a syntactically valid `DATABASE_URL`, but does not connect to PostgreSQL. `npm run db:generate` supplies a loopback development placeholder only when `DATABASE_URL` is unset; an exported value or `.env` value takes precedence. `npm run lint`, `npm run build`, and `npm test` run generation automatically before their checks, so a fresh `npm ci` checkout is ready without committing a generated client or real credentials.

Use Prisma migrations for schema changes. `db:push` is intentionally not provided. Create new migration directories; never edit an applied migration. `npm run db:migrate` is for authoring a local migration. `npm run db:migrate:deploy` applies reviewed migrations. Check status with `npm run db:migrate:status`.

The seed is a single serializable transaction. It inserts missing rows and leaves existing catalogue rows untouched, including administrator changes. Source identifiers and mappings are validated before writes. Explicit-ID sequences are advanced after inserts.

## Tests

```bash
npm test                         # 80 static-mode tests; cannot connect to PostgreSQL
npm run test:integration         # PostgreSQL mutation tests; restricted to user_store_test_db
npm run db:migrate:test          # apply migrations to user_store_test_db only
```

Integration-test startup validates the `TEST_DATABASE_URL` database name and replaces `DATABASE_URL` with that URL before importing Prisma. It refuses to run if the test URL points at `user_store_db`. Use only synthetic records in these tests. Do not point the test URL at customer data.

Transactions use PostgreSQL `SERIALIZABLE` isolation, a 15-second transaction timeout, a 5-second acquisition wait, and up to three retries for serialization conflicts. Inventory uses an atomic conditional increment and a database nonnegative check. Refund requests are idempotent, count against the verified captured amount, and remain `requested` until an external provider confirms execution. Payment confirmation requires verified provider evidence; no payment provider is configured in this phase.

## Backup and restore

Create a custom-format backup without a TTY:

```bash
docker exec user_store_postgres pg_dump -U user_store_user -d user_store_db -F c -b > user_store_backup.dump
```

Restore only to a newly created, separate disposable database. Do not restore over `user_store_db`:

```bash
docker exec user_store_postgres createdb -U user_store_user user_store_restore_check
docker exec -i user_store_postgres pg_restore -U user_store_user -d user_store_restore_check --no-owner --no-privileges < user_store_backup.dump
```

Compare table and catalogue counts and inspect constraints before considering the restore verified. Drop only the disposable restore database after checks are complete.

## Security notes

Prisma dependencies are pinned to stable 7.10.1 (no Prisma 8 RC); `effect` is overridden to a patched compatible 3.x release. `npm audit` should be run after dependency changes. The project does not yet implement administrator authentication, payment provider verification, or an external refund executor. Payment confirmation therefore remains unavailable, and refund rows record requests only. Keep database credentials and backups access-controlled.
