# User Store — Digital Services, CSC Help Desk & Everyday Store

> **আপোনাৰ আমাৰ দোকান** — Local destination for CSC government services, Driving Licence & RTO guidance, PAN/Voter/ID card assistance, Xerox & printing, Online Card & PDF Centre, Banking & utility support, Agriculture & farmer assistance, Application Tracking, and everyday stationery/electronics.

## Technology Stack

- **Runtime**: Node.js 22 (ESM)
- **Server**: Express 5 (`server.ts`)
- **Language**: TypeScript 7 (strict mode)
- **Templates**: Server-rendered EJS (`views/`)
- **Frontend**: Vanilla CSS (`public/static/core/css/site.css`) & progressive enhancement JavaScript (`views/partials/footer.ejs`)
- **Validation & Testing**: Node built-in test runner (`npx tsx --test`), `tsc --noEmit`, live portal validator (`scripts/validate-links.ts`), and Playwright Chromium E2E checks

## Key Features & Public Routes

- `/` — Homepage with hero banner, 8 quick-access category tiles, featured services, product spotlight, promotions, and contact desk section
- `/services/` — Unified Services Catalogue across all 8 active service categories (`csc`, `rto`, `id_cards`, `xerox`, `cards`, `banking`, `agriculture`, `tracking`)
- `/services/csc/` — CSC Government Services (`5` active guides + detail pages)
- `/services/rto/` — Driving Licence & RTO Services (`10` active guides + detail pages)
- `/services/id-cards/` — PAN, Voter & ID Card Services (`10` active guides + detail pages)
- `/services/printing/` — Xerox & Printing (`12` active guides + detail pages)
- `/services/card-pdf/` — Online Card & PDF Centre (`19` active guides + detail pages; legacy `/cards-pdf/` issues a `301` permanent redirect)
- `/services/banking-utility/` — Banking & Utility Help (`30` active guides + detail pages)
- `/services/agriculture/` — Agriculture & Farmer Support (`35` active guides + detail pages)
- `/track/` — Official Application Tracking Hub (`31` active guides across 6 tracking categories with provider switching)
- `/shop/` — Online Store (`4` active products across `3` categories, live search, category filters, sorting, Quick View modal, WhatsApp order generation, and custom product request)
- `/contact/` — Contact Desk (`VERIFIED_CONTACT_INFO`), live WhatsApp enquiry builder with plain-text validation, verified phone (`+91 80992 99492`), email (`userstore2020@gmail.com`), and Instagram (`@user.store2020`)
- `/search/` & `/api/search` — Global unified search with British/American `licence`/`license` normalization and scope-aware JSON autocomplete
- `/robots.txt` & `/sitemap.xml` — Dynamic crawler directives and canonical sitemap
- Branded `404` (`views/errors/404.ejs`) and `500` (`views/errors/500.ejs`) error pages plus JSON `404`/`500` responses for `/api/*`

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template and configure values
cp .env.example .env

# 3. Start development server on port 3000
npm run dev
```

### Environment Variables (`.env.example`)

| Variable | Default / Example | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port bound by Express |
| `HOST` | `0.0.0.0` | Network interface bind address |
| `APP_URL` | `https://example.com` | Public base URL used for canonical links, `robots.txt`, and `sitemap.xml` |
| `ALLOWED_HOSTS` | _(optional)_ | Allowed host configuration |
| `DEBUG` | `false` | Controls stack trace exposure (keep `false` in production) |
| `SECRET_KEY` | _(required in production)_ | Reserved session/app secret for Phase 2 backend features |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run TypeScript Express server directly via `tsx server.ts` |
| `npm run lint` | Run strict TypeScript typecheck (`tsc --noEmit`) |
| `npm run build` | Compile `server.ts` and `src/**/*.ts` into `dist/` |
| `npm start` | Start compiled production server (`node dist/server.js`) |
| `npx tsx --test tests/*.test.ts` | Run the full 65-test unit and HTTP integration suite |
| `npm run validate:links` | Probe all 36 registered government portals in `src/data/official_portals.ts` |

## Security & Privacy Boundaries (Phase 1)

- User Store does **not** collect Aadhaar numbers, PAN numbers, OTPs, banking passwords, or PINs on this website. All official portal checks and submissions happen on the customer's official government portal.
- Security response headers (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) and `x-powered-by: false` are enforced in `server.ts`.
- Official portal buttons validate URLs against `OFFICIAL_PORTALS_REGISTRY` via `isPortalActionAvailable` and block unsafe protocols.

## Phase 2 Transition Notes

See `docs/PHASE_1_FINAL_AUDIT.md` for the full Phase 1 audit report, test telemetry, and Phase 2 **PostgreSQL + Prisma** data mapping readiness.
