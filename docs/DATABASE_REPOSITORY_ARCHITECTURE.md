# User Store — Database Repository & Service Architecture (Prompt 14D)

**Architecture Standard**: Clean separation of concerns between HTTP route handlers, domain repositories, and Prisma data access.  
**Data Source Mode**: Validated via `DATA_SOURCE` environment variable (`static` or `postgres`).

---

## 1. Architecture Overview

```
[ Express Route Handlers (server.ts) ]
               │
               ▼
   [ Domain Repositories (src/repositories/) ]
               │
    ┌──────────┴──────────┐
    ▼                     ▼
[ Static Mode ]     [ Postgres Mode ]
(src/data/*.ts)     (Prisma Client / PostgreSQL 16+)
```

---

## 2. Configurable Data Source (`DATA_SOURCE`)

- **`static`**: Uses in-memory TypeScript fixtures under `src/data/`. Permitted for development, automated unit test suites, and Google AI Studio live preview mode.
- **`postgres`**: Authoritative mode connecting directly to PostgreSQL via Prisma Client. Required in production environments (`NODE_ENV=production`).
- **Safety Rule**: Never silently falls back to static data if PostgreSQL is unreachable in `postgres` mode. If database queries fail in `postgres` mode, appropriate HTTP `503 Service Unavailable` responses are returned.

---

## 3. Implemented Repositories (`src/repositories/`)

1. **`serviceRepository`**: Manages service categories, service catalogue items, aliases, pricing records, and promotion campaigns.
2. **`productRepository`**: Manages retail product categories, active products, inventory stock levels, and pricing.
3. **`portalRepository`**: Manages the official government portal registry and verification classifications (`VERIFIED_WORKING`, `VERIFIED_RESTRICTED`).
4. **`settingRepository`**: Manages business configurations and verified contact information (`VERIFIED_CONTACT_INFO`).

---

## 4. Health & Readiness Endpoints

- **`/api/health`**: Liveness check returning HTTP `200 OK` when the Express application process is running.
- **`/api/ready`**: Readiness check evaluating the configured data source. In `postgres` mode, pings PostgreSQL via `SELECT 1`. Returns HTTP `200 OK` if ready or HTTP `503 Service Unavailable` if database connectivity fails.

---

## 5. Environment Variables (`.env.example`)

```env
PORT=3000
HOST=0.0.0.0
APP_URL=
DEBUG=false
DATA_SOURCE=static
DATABASE_URL=postgresql://user_store_user:user_store_password@localhost:5432/user_store_db?schema=public
TEST_DATABASE_URL=postgresql://user_store_user:user_store_password@localhost:5432/user_store_test_db?schema=public
```
