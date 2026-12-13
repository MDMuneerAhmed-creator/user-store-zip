# User Store — Phase 1 Final Audit, Testing & Optimization Report

**Audit Date**: December 13, 2026  
**Stack**: Node.js 22 · Express 5 · TypeScript · EJS · Vanilla CSS/JS  
**Design Baseline Preserved**: Cream background `#F7F4ED`, white card surface `#FFFFFF`, User Store branding, Assamese homepage tagline (`আপোনাৰ আমাৰ দোকান`), English UI across subpages, black footer, and floating green WhatsApp assistance button.

---

## 1. Card & PDF Centre Accessibility Fix

### Root Causes Found
1. **Nav active-state collision**: `server.ts` / `header.ejs` matched `/services/card-pdf/` against `/services` first, causing **Digital Services** to highlight instead of **Card & PDF Centre**.
2. **Stale `/cards-pdf/` hrefs**: Header dropdown, desktop/mobile navigation links, home quick-access/featured cards, and store service hub `detailHref` (`id: 5`) pointed to `/cards-pdf/` instead of canonical `/services/card-pdf/`.
3. **Shadowed duplicate route & unused template**: `server.ts` defined `app.get("/cards-pdf/")` twice and left an unreferenced `/views/services/cards_pdf.ejs` template on disk.

### Fixes Applied
- Standardized all navigation, homepage, service catalogue, sitemap, and mobile drawer links to canonical `/services/card-pdf/`.
- Updated `/cards-pdf/` and `/cards-pdf/:slug/` redirects (`301`) to `/services/card-pdf/` and `/services/card-pdf/:slug/` while removing the shadowed duplicate handler.
- Updated `header.ejs` (`isCardPdfNav` / `isServicesNav`) and `footer.ejs` (`resolveNavKey`) so `/services/card-pdf/` highlights **only** `Card & PDF Centre` (`aria-current="page"`).
- Deleted unused `/views/services/cards_pdf.ejs`.

---

## 2. Catalogue, Data Integrity & Cleanup Fixes

| Area | Issue Found | Resolution |
| --- | --- | --- |
| `src/data/printing_services.ts` | Typo `"Xerox & PrintingServices"` | Corrected to `"Xerox & Printing Services"` |
| `src/data/printing_services.ts` | Inactive/broken `relatedServiceSlugs` (`pvc-card-print`, `project-report-binding`, `application-letter-typing`) | Updated to verified active slugs (`pdf-document-printing`, `document-formatting`, `document-scanning`) |
| `src/data/card_pdf_services.ts` | Self-referencing `rc-download` in `relatedServiceSlugs`; duplicate draft ID `981` colliding with `tracking_services.ts` | Replaced with `["driving-licence-download", "pan-card-pdf-download", "aadhaar-card-pdf-download"]`; re-numbered draft ID to `978` |
| `src/data/banking_utility_services.ts` | Duplicate draft IDs `931, 932, 933` colliding with `rto_services.ts` | Re-numbered draft IDs to `961, 962, 963` |
| `src/data/id_cards_services.ts` | Deprecated `secondaryPortal` link `https://www.nvsp.in/` on `new-voter-id` | Removed deprecated portal; kept verified `https://voters.eci.gov.in/` |
| `src/data/store.ts` | Hub cards (`id: 4`, `id: 5`) lacked explicit `detailHref` | Added `/services/printing/` (`id: 4`) and `/services/card-pdf/` (`id: 5`) |
| Workspace hygiene | Unused AI Studio screenshot assets (`/public/assets/aistudio/`), `/bun.lock`, missing `.gitignore`, incomplete `.env.example` | Removed unused artifacts & lockfile; added `.gitignore` and complete `.env.example` (`PORT`, `HOST`, `APP_URL`, `ALLOWED_HOSTS`, `DEBUG`, `SECRET_KEY`) |

---

## 3. Security, Accessibility & SEO Hardening

- **Security (`server.ts`)**:
  - `app.disable("x-powered-by")`, `app.set("trust proxy", 1)`, `100kb` JSON/urlencoded limits.
  - Security headers on all responses: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and strict `Content-Security-Policy` (`object-src 'none'`, `base-uri 'self'`, `frame-ancestors *` for embedded preview compatibility).
  - Tightened `isPortalActionAvailable` so external actions must resolve to `https://wa.me/` or a `VERIFIED_WORKING` / `VERIFIED_RESTRICTED` entry in `OFFICIAL_PORTALS_REGISTRY`, rejecting unknown/unsafe URLs.
  - Branded HTML `500` error page (`views/errors/500.ejs`) + JSON `404`/`500` handling on `/api/*`.
- **Accessibility (WCAG 2.2 AA)**:
  - Fixed secondary text contrast: darkened `--text-secondary` from `#64748B` (`4.33:1` on `#F7F4ED` — failed AA) to `#526071` (`5.85:1` on `#F7F4ED` and `6.42:1` on `#FFFFFF`).
  - Added `.us-skip-link` ("Skip to main content") targeting `<main id="main-content" tabindex="-1">`.
  - Preserved Quick View modal focus trapping, Escape dismissal, and zero-stock quantity disabling (`"Enquire Availability on WhatsApp"`).
  - Confirmed `h1Count === 1`, `missingAlt === 0`, and `naturalWidth > 0` across audited routes.
- **SEO & Technical Metadata**:
  - Added `/robots.txt` (`Disallow: /api/`, `Sitemap:` pointer) and dynamic `/sitemap.xml` covering all canonical public routes and `144` active service detail routes without deprecated `/cards-pdf/` URLs.
  - Added `<link rel="canonical">`, OpenGraph, Twitter Card tags, and verified-fields-only Schema.org JSON-LD (`Store` & `WebSite`) in `views/partials/header.ejs`.

---

## 4. Official Portal Verification (`npm run validate:links`)

Executed live HTTP probes against `OFFICIAL_PORTALS_REGISTRY` (`36` unique registered government portals):
- **Fully Working (`HTTP 200`)**: `17`
- **Legitimate WAF / Firewall Restricted**: `19` (e.g., UIDAI myAadhaar, Sarathi/Vahan Parivahan, Protean/UTIITSL PAN, Sewa Setu, PM-KISAN, PMFBY, NHA Beneficiary, Assam e-District)
- **Broken / NXDOMAIN**: `0`

---

## 5. Performance Comparison (Chromium Headless, 1440×900)

| Route | Metric | BEFORE | AFTER | Delta |
| --- | --- | --- | --- | --- |
| `/` | TTFB / DCL / Load | `6ms / 177ms / 294ms` | `8ms / 243ms / 243ms` | `-51ms` Load |
| `/` | **LCP** (`fetchpriority="high"`) | **`308ms`** | **`220ms`** | **`-88ms (-28.6%)`** |
| `/` | CLS | `0.0009` | `0.0010` | Clean (`<= 0.01`) |
| `/services/card-pdf/` | TTFB / DCL / Load / LCP | `24ms / 141ms / 152ms / 184ms` | `25ms / 209ms / 210ms / 212ms` | Active nav bug fixed |
| `/shop/` | Load / LCP / CLS | — | `207ms / 240ms / 0.0121` | `0` broken images |
| `/services/csc/income-certificate/` | Load / LCP / CLS | — | `215ms / 212ms / 0.0069` | Checklist + FAQ verified |

Static asset caching enabled (`maxAge: "7d"`, immutable/etag cache-friendly headers) and CSS bumped to `?v=13`.

---

## 6. Responsive & Cross-Viewport Matrix (Chromium Headless)

Tested `7` representative routes (`/`, `/services/`, `/shop/`, `/services/card-pdf/`, `/services/csc/income-certificate/`, `/track/`, `/contact/`) across all `10` target widths:

- `320px`: `0px` horizontal overflow
- `360px`: `0px` horizontal overflow
- `375px`: `0px` horizontal overflow (mobile drawer open/close & `/services/card-pdf/` link verified)
- `390px`: `0px` horizontal overflow
- `414px`: `0px` horizontal overflow
- `768px`: `0px` horizontal overflow
- `1024px`: `0px` horizontal overflow
- `1280px`: `0px` horizontal overflow
- `1440px`: `0px` horizontal overflow
- `1920px`: `0px` horizontal overflow

Total runtime errors across all E2E & responsive runs: **`0` console errors, `0` page errors, `0` broken images, `0` unexpected HTTP >=400 responses**.  
*(Environment note: Chromium headless was tested directly; Firefox and WebKit browser binaries are not installed in this Linux container.)*

---

## 7. Automated Test Coverage

- `npx tsx --test tests/*.test.ts`: **65 / 65 passing** (`0` failing), including `tests/audit_e2e_routes.test.ts` covering route HTTP statuses, Card & PDF active navigation state, `301` redirect, all `14` search terms + spelling normalization, inactive draft exclusion, portal safety helper, security headers, SEO endpoints, store pricing/stock checks, and HTML/JSON `404` handling.
- `npm run build` + `node dist/server.js` production smoke check on port `3005`: HTTP `200` confirmed on `/`, `/services/card-pdf/`, `/sitemap.xml`, and `/robots.txt`.

---

## 8. Phase 2 Readiness Inventory (PostgreSQL + Prisma)

Phase 1 maintains strongly typed TypeScript interfaces in `src/data/store.ts` and category data modules without adding premature Phase 2 runtime dependencies. When transitioning to Phase 2:

1. **Catalogue Models**: `ServiceCategory` (`8` categories), `Service` (`144` active unified items + drafts guarded by `is_active` and `verificationStatus`), `ProductCategory` (`3` categories), `Product` (`4` active SKUs with `price`, `stock_quantity`, `sku`), and `OfficialPortal` (`36` audited government domains).
2. **Transaction & Operations Models (Scaffolded in `src/data/store.ts`)**:
   - `ServiceApplication` (application number, applicant summary without storing sensitive OTPs/passwords, status lifecycle: `submitted -> under_review -> waiting_documents -> in_progress -> completed | rejected | cancelled`, staff notes).
   - `PaymentTransaction` (reference type/id, amount, provider order/payment IDs, verification timestamp).
3. **Recommended Phase 2 Rollout Order**:
   - Initialize PostgreSQL + Prisma schema matching existing entity types.
   - Seed verified active services, categories, products, and official portal records via idempotent Prisma seed script.
   - Add staff authentication (`SECRET_KEY`), rate-limited intake endpoints, signed webhooks for authorized payment gateways, and admin catalogue CRUD while keeping public PII collection strictly off citizen portal tracking flows.
