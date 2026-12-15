# Phase 4 Frontend Handover (Stages 16A, 16B & 16C)

**Authoritative Production Baseline:** GitHub repository `MDMuneerAhmed-creator/user-store-zip` at commit `956d1f36c4db144417f5c058176a3f6af755b975`  
**Scope:** Frontend-only UI/UX implementation using isolated synthetic fixtures in non-production static preview mode (`DATA_SOURCE=static`). No PostgreSQL schema, migration, authentication, MFA, RBAC, CSRF, or Razorpay integration changes were made.

---

## 1. Summary of Completed Stages

### Stage 16A — Customer Dynamic Service Application Form Interface
- Multi-step 6-stage customer application journey (`/preview/apply/` and `/preview/apply/:slug/`):
  1. Service information (including all 5 processing modes: `MANUAL`, `AUTOMATIC_API`, `AUTOMATIC_LOCAL`, `HYBRID`, `DISABLED`)
  2. Applicant details (dynamic fields, structured residential address composite, inline validation)
  3. Required service information (conditional fields and choices)
  4. Document requirements (dropzone staging UI, simulated upload progress, conditional checklist items)
  5. Review application (section edit jump controls, consent confirmation, illustrative pricing summary)
  6. Payment summary (disabled preview control)
- Sticky two-column desktop summary sidebar + responsive layout (`320px`–`1440px`) preserving User Store tokens (`Outfit`, `DM Sans`, `#364EEF`, `#EE0000`, `#F7F4ED`, `#FFFFFF`, `#E5E2DA`, `#111827`).

### Stage 16B — Administrator Dynamic Service Form Builder Interface
- Administrator form management dashboard (`/preview/admin/forms/`): KPI cards, search, category & status filters (`PUBLISHED`, `DRAFT`, `ARCHIVED`), services without configured forms, create/edit/duplicate/preview/version history/archive actions.
- Three-panel visual form builder (`/preview/admin/forms/new/` and `/preview/admin/forms/:slug/`):
  - Left panel: 16-component field & structure palette
  - Center panel: Step 2 / Step 3 / Step 4 canvas with drag-and-drop and keyboard reordering, duplication, and removal
  - Right panel: Selected field configuration including sensitivity classification (`PUBLIC`, `INTERNAL`, `PII_STANDARD`, `RESTRICTED_IDENTITY`) and structured `AND`/`OR` conditional rules (no `eval` or arbitrary JS).
- Mobile responsive tabbed layout.

### Stage 16C — Application Review, Dynamic Pricing & Status Interface
- **Extended Stage 16A Review (`views/applications/components/review_summary.ejs` & `public/static/core/js/application-form.js`)**:
  - Displays customer instructions, masked sensitive sample identifiers (email, mobile, DOB, and ID/account fields), consent declaration, document checklist, section Edit buttons, and complete customer-facing pricing breakdown.
  - Replaced `sessionStorage` draft persistence with strict in-memory page state so sensitive applicant information is never stored in browser storage.
- **Integer-Paise Dynamic Pricing (`src/preview/pricingFixtures.ts`, `src/preview/applicationFixtures.ts`, `views/applications/components/pricing_summary.ejs`)**:
  - All monetary values represented in integer paise (`governmentFeePaise`, `assistanceFeePaise`, `optionalCharges[].amountPaise`, `discounts[].amountPaise`, `taxPaise`, `providerCostPaise`).
  - Strictly separates internal `providerCostPaise` and estimated gross margin from all customer-facing views and serialized payloads.
  - Clearly labels all prices as illustrative placeholders without inventing official government fees or statutory tax rates.
- **Payment Summary Checkout Preparation (`views/applications/apply.ejs` Step 6)**:
  - Displays synthetic application reference preview, selected service, `Payment Pending` status indicator, complete fee breakdown, total payable, payment instructions, refund policy placeholder, secure payment information, **Back to Application** button, and disabled **Proceed to Secure Payment — Preview Disabled** button (zero card/UPI/banking credential inputs; Razorpay not configured).
- **Administrator Service Pricing & Snapshot Preview (`/preview/admin/pricing/`)**:
  - Service search & category filter, pricing editor (government fee, assistance fee, internal provider cost, optional charges, discounts, configurable tax placeholder, availability status, effective date, change reason, estimated gross margin), side-by-side customer-facing preview, confirmation modal, and simulated price history.
  - Live **Price Version & Snapshot Demonstration** showing locked submitted applications retaining their quoted version, new unsubmitted applications adopting newly published versions, and expired quotations requiring recalculation + customer confirmation.
- **Reusable 12-State Application Status Interface (`views/applications/components/status_indicator.ejs`)**:
  - Covers `Draft`, `Payment Pending`, `Payment Verified`, `Under Review`, `Processing`, `Additional Details Required`, `Applied`, `Awaiting Approval`, `Approved`, `Completed`, `Rejected`, and `Refunded` with accessible non-color-only text & markers and explicit **Applied vs. Completed** distinction.

---

## 2. File Inventory

### A. Newly Created Files (Intentional Frontend & Preview Deliverables)

| File | Stage | Category | Purpose |
| :--- | :--- | :--- | :--- |
| `src/preview/applicationFixtures.ts` | 16A / 16C | Preview Fixture | Synthetic customer service definitions, fields, documents, instructions, and integer-paise customer pricing |
| `src/preview/adminFormFixtures.ts` | 16B | Preview Fixture | Synthetic managed form schemas, 16-item palette, sensitivity metadata, structured condition evaluator |
| `src/preview/pricingFixtures.ts` | 16C | Preview Fixture | Integer-paise admin pricing configs, margin helpers, price history, snapshot demos, 12-status catalog |
| `src/preview/applicationPreviewRoutes.ts` | 16A / 16B / 16C | Preview Router | Non-production static preview router (`/preview/*` and preview-only `/admin/login/` fallback) |
| `views/applications/preview_hub.ejs` | 16A / 16C | View (Preview Hub) | Preview directory linking Stage 16A services, Stage 16B builder, and Stage 16C pricing |
| `views/applications/apply.ejs` | 16A / 16C | View (Transferable UI) | Reusable 6-step customer application & checkout summary template |
| `views/applications/admin_forms_dashboard.ejs` | 16B / 16C | View (Transferable UI) | Admin dynamic form management dashboard |
| `views/applications/admin_form_builder.ejs` | 16B | View (Transferable UI) | Three-panel visual form builder template |
| `views/applications/admin_pricing.ejs` | 16C | View (Transferable UI) | Admin service pricing configurator, price snapshot demo, and 12-status showcase |
| `views/applications/components/progress_stepper.ejs` | 16A | Shared Partial | 6-step accessible progress stepper |
| `views/applications/components/processing_badge.ejs` | 16A | Shared Partial | 5-mode processing representation card/chip |
| `views/applications/components/form_field.ejs` | 16A | Shared Partial | Dynamic renderer for all supported field types & conditional attributes |
| `views/applications/components/document_upload.ejs` | 16A | Shared Partial | Document checklist & upload staging dropzone component |
| `views/applications/components/review_summary.ejs` | 16A / 16C | Shared Partial | 5-section review screen with customer instructions, masked identifier notice, and section edit controls |
| `views/applications/components/pricing_summary.ejs` | 16A / 16C | Shared Partial | Customer-facing integer-paise pricing breakdown component |
| `views/applications/components/status_indicator.ejs` | 16C | Shared Partial | Reusable 12-state application lifecycle status indicator |
| `public/static/core/css/applications.css` | 16A / 16C | Stylesheet | Customer application, review, checkout summary, and status indicator styles |
| `public/static/core/css/admin-form-builder.css` | 16B | Stylesheet | Admin form dashboard and 3-panel visual builder styles |
| `public/static/core/css/admin-pricing.css` | 16C | Stylesheet | Admin pricing configurator, snapshot grid, and 12-status showcase styles |
| `public/static/core/js/application-form.js` | 16A / 16C | Client Script | Step navigation, conditional logic, integer-paise math, identifier masking, in-memory draft state |
| `public/static/core/js/admin-form-dashboard.js` | 16B | Client Script | Form search, filtering, duplication, version modal, and archive simulation |
| `public/static/core/js/admin-form-builder.js` | 16B | Client Script | Palette insertion, drag-and-drop/keyboard reorder, property & structured rule editor |
| `public/static/core/js/admin-pricing.js` | 16C | Client Script | Admin pricing editor, integer-paise margin calculator, customer preview, snapshot & expiry recalculation |
| `tests/application_preview.test.ts` | 16A / 16C | Automated Test | Tests for Stage 16A fixtures, preview routes, and safe `/admin/login/` static preview |
| `tests/admin_form_builder.test.ts` | 16B | Automated Test | Tests for Stage 16B palette, structured condition evaluator, routes, and JS safety |
| `tests/stage16c_pricing_review.test.ts` | 16C | Automated Test | Tests for integer-paise math, 12 statuses, masking, checkout summary, pricing UI, and JS safety |
| `docs/PHASE_4_FRONTEND_HANDOVER.md` | 16C | Documentation | Consolidated Phase 4 frontend handover report |

### B. Modified Files (Categorized Strictly)

#### Intentional Frontend & Navigation Edits
1. `views/partials/footer.ejs`: Added `<li><a href="/admin/login/">Admin</a></li>` immediately below `Contact Us` in the Explore section.
2. `public/static/core/css/site.css`: Removed cross-document `@view-transition { navigation: auto; }` opt-in so full-page and iframe navigations (such as clicking **Admin** to `/admin/login/`, which loads `admin.css`) do not trigger browser `Transition was aborted because of invalid state. ViewTransition opt-in disabled` errors while preserving JS in-page transitions.

#### Preview-Only & Automatic AI Studio Import Compatibility Edits (Do NOT Transfer Blindly)
1. `server.ts`:
   - *Import compatibility*: Removed `X-Frame-Options: DENY` and `frame-ancestors 'none'` in CSP to allow rendering inside the AI Studio preview iframe.
   - *Preview mount*: Added `else if (process.env.NODE_ENV !== "production") { app.use(createApplicationPreviewRouter()); }` when `getDataSourceMode() !== "postgres"`.
2. `views/admin/login.ejs`:
   - *Preview-only branch*: Added `isPreviewMode` notice (`"Administrator login is temporarily unavailable in this preview environment."`), `novalidate`, and disabled `Sign In` button strictly when `previewMode: true` is passed by the preview router; real PostgreSQL render path remains unchanged.
3. `package.json`:
   - *Import compatibility*: Replaced native `argon2` dependency with `@node-rs/argon2` (Node 22 prebuilt binary compatibility in the AI Studio container).
   - *Prisma startup hook changes*: Added `"postinstall": "npm run db:generate"` and `"predev": "npm run db:generate"` (details in Section 6).
4. `src/auth/passwordService.ts`:
   - *Import compatibility*: Updated import from `argon2` to `@node-rs/argon2` with compatible options.
5. `src/config/dataSource.ts`:
   - *Import compatibility*: Changed default/invalid fallback to return `"static"` when PostgreSQL environment variables are absent rather than throwing on boot.
6. `src/db/client.ts`:
   - *Import compatibility*: Added `createMockPrisma()` proxy fallback in static mode / missing DB environments so the static preview server boots without PostgreSQL.
7. `prisma.config.ts`:
   - *Import compatibility*: Added fallback local PostgreSQL URL when `DATABASE_URL` is unset so `prisma generate` succeeds without `.env` credentials.
8. `.env.example`:
   - *Import compatibility*: Synchronized preview/example environment documentation without secrets.
9. Removed `/bun.lock` during initial migration.

---

## 3. Selective Local Transfer Guide

### Files Recommended for Selective Local Integration
Transfer these UI views, partials, stylesheets, and client scripts into your authoritative local branch, then adapt their data/form actions from `/preview/*` to authenticated customer/admin routes:
- **Views & Partials**:
  - `views/partials/footer.ejs` (Explore `Admin` link; also inspect `public/static/core/css/site.css` change if desired)
  - `views/applications/apply.ejs` (update `<form>`, preview banners, and action URLs to real customer routes)
  - `views/applications/admin_forms_dashboard.ejs`
  - `views/applications/admin_form_builder.ejs`
  - `views/applications/admin_pricing.ejs`
  - All partials under `views/applications/components/` (`progress_stepper.ejs`, `processing_badge.ejs`, `form_field.ejs`, `document_upload.ejs`, `review_summary.ejs`, `pricing_summary.ejs`, `status_indicator.ejs`)
- **Stylesheets**:
  - `public/static/core/css/applications.css`
  - `public/static/core/css/admin-form-builder.css`
  - `public/static/core/css/admin-pricing.css`
- **Client Scripts**:
  - `public/static/core/js/application-form.js`
  - `public/static/core/js/admin-form-dashboard.js`
  - `public/static/core/js/admin-form-builder.js`
  - `public/static/core/js/admin-pricing.js`

### Preview-Only Files (Exclude from Production Deployments)
- `src/preview/applicationFixtures.ts`
- `src/preview/adminFormFixtures.ts`
- `src/preview/pricingFixtures.ts`
- `src/preview/applicationPreviewRoutes.ts`
- `views/applications/preview_hub.ejs`
- Preview-only `tests/application_preview.test.ts`, `tests/admin_form_builder.test.ts`, `tests/stage16c_pricing_review.test.ts` (keep only if adapted or scoped to dev preview)
- Preview-only `previewMode` branch in `views/admin/login.ejs`

### Shared Component Dependencies
- Header & Footer shell (`views/partials/header.ejs`, `views/partials/footer.ejs`, `public/static/core/css/site.css?v=14`)
- Service SVG icon partial (`views/services/_csc_icon.ejs`)
- Customer & Admin pricing/status partials (`views/applications/components/pricing_summary.ejs`, `views/applications/components/status_indicator.ejs`, `views/applications/components/processing_badge.ejs`)
- Application templates depend on `applications.css`; Admin builder templates depend on `applications.css` + `admin-form-builder.css`; Admin pricing depends on `applications.css` + `admin-form-builder.css` + `admin-pricing.css`.

---

## 4. Required Local Integration & Remaining Backend Work

1. **PostgreSQL Schema & Prisma Models (Phase 4 Backend)**:
   - Service form definitions, versioned form schemas (`DRAFT` / `PUBLISHED` / `ARCHIVED`), field sensitivity classifications, structured conditional rule JSON, and document requirement rules.
   - Service pricing tables storing all amounts in integer paise (`governmentFeePaise`, `assistanceFeePaise`, internal `providerCostPaise`, optional add-ons, discounts, tax config, effective dates, change reasons, and immutable price history versions).
   - Customer application records, immutable **Price Snapshot** table bound at quotation/checkout creation (with `quoteExpiresAt`, `quotedVersion`, and server-enforced recalculation + customer re-confirmation when expired).
2. **Route & Auth Integration**:
   - Mount customer application & checkout endpoints behind customer authentication + CSRF protection (`src/auth/routeAccessPolicy.ts`, `src/auth/customerAuthenticationRoutes.ts`).
   - Mount form builder and pricing management endpoints behind administrator authentication, MFA assurance, RBAC role guards, and CSRF (`src/auth/adminAuthenticationRoutes.ts`, `src/auth/routeAccessPolicy.ts`).
   - Strip all internal fields (`providerCostPaise`, gross margin) server-side before returning DTOs to customer routes or EJS views.
3. **Server-Side Validation, File Storage & Payments**:
   - Server-side re-validation of dynamic schemas, conditional rules, and document MIME/size limits (never rely on client validation).
   - Secure private object storage / signed upload URLs for applicant documents.
   - Razorpay order creation (`POST /payments/orders/`), cryptographic webhook & signature verification (`/payments/webhook/`), idempotent payment capture, and refund policy workflows.
   - Audited state machine for the 12 application lifecycle statuses (`DRAFT` through `COMPLETED` / `REJECTED` / `REFUNDED`) and customer notifications.

---

## 5. Validation Results & Browser Limitations

### Observed Automated & HTTP Verification Results
- **Static Test Suite (`npm test` -> `DATA_SOURCE=static NODE_ENV=test tsx --test tests/*.test.ts`)**: **100 / 100 passing** (`pass 100`, `fail 0`), covering all original static tests plus Stage 16A, Stage 16B, Stage 16C, and `/admin/login/` static preview checks.
- **TypeScript Check (`npm run lint` -> `tsc --noEmit`)**: **Passed with 0 errors**.
- **Production Build (`npm run build` -> `tsc`)**: **Succeeded cleanly**.
- **Client JavaScript Syntax (`node --check public/static/core/js/*.js`)**: **Passed** on all 8 client scripts (`admin-auth.js`, `admin-form-builder.js`, `admin-form-dashboard.js`, `admin-pricing.js`, `application-form.js`, `auth-forms.js`, `password-reset.js`, `registration.js`).
- **Live HTTP Endpoint Checks (`http://127.0.0.1:3000`)**:
  - Public routes: `/` (`200`), `/services/` (`200`), `/shop/` (`200`), `/track/` (`200`), `/contact/` (`200`)
  - Admin login safe preview: `/admin/login/` (`200` HTML with disabled submit & preview notice); `/admin/` remains `501` (`{"error":"Not yet migrated"}`)
  - Preview routes: `/preview/apply/` (`200`), `/preview/apply/income-certificate-preview/` (`200`), `/preview/admin/forms/` (`200`), `/preview/admin/forms/income-certificate-preview/` (`200`), `/preview/admin/pricing/` (`200`)

### Browser & Database Validation Limitations
- **No headless browser engine (Playwright / Puppeteer / Chromium)** is installed in this AI Studio container. Therefore, live interactive DOM layout rendering across `320px`, `390px`, `768px`, `1024px`, and `1440px` viewports, drag-and-drop pointer interactions, focus ring traversal, and visual overflow were **not executed in a real browser** here — responsive breakpoints and accessible markup were implemented in CSS/EJS and verified via static/HTTP checks. Perform a real browser pass locally across all 5 breakpoints before production merge.
- **PostgreSQL integration tests** (`test:auth:integration`, `test:admin-auth:integration`, `test:integration`, etc.) were **not executed** in this container because PostgreSQL is not provisioned in the AI Studio preview environment.

---

## 6. AI Studio Compatibility Changes & `package.json` Prisma Hooks (Do Not Transfer)

The following automatic compatibility modifications were required strictly to boot and preview the imported repository inside Google AI Studio without a local PostgreSQL server and must **not** overwrite the authoritative local repository (`956d1f36c4db144417f5c058176a3f6af755b975`):
1. **`package.json` Prisma startup hooks**:
   - Added `"postinstall": "npm run db:generate"` and `"predev": "npm run db:generate"`.
   - **Purpose**: In AI Studio's pre-warming/cold-container lifecycle, `tsx server.ts` is launched via `npm run dev` before any manual Prisma step runs. Without `predev`/`postinstall` regenerating `@prisma/client`, `server.ts` crashed on boot with `SyntaxError: The requested module '@prisma/client' does not provide an export named 'PrismaClient'`. On the local production repo, keep your explicit build/migration workflow rather than running Prisma generate implicitly before every `dev` boot unless desired.
2. **Argon2 replacement (`package.json` & `src/auth/passwordService.ts`)**: Replaced native `argon2` with `@node-rs/argon2` for container binary compatibility. Keep authoritative `argon2` configuration in production if preferred and verified.
3. **Static & Mock Database Fallbacks (`src/config/dataSource.ts`, `src/db/client.ts`, `prisma.config.ts`, `.env.example`)**: Added silent fallback to `"static"` mode and `createMockPrisma()` when PostgreSQL env vars are absent. **Do not transfer** these fallbacks into production, where missing `DATABASE_URL` must fail closed.
4. **Iframe CSP Relaxation & Preview Router Mount (`server.ts`, `views/admin/login.ejs`)**: Removed `X-Frame-Options: DENY` / `frame-ancestors 'none'` for the AI Studio preview iframe and added the `previewMode` `/admin/login/` fallback. Restore strict `X-Frame-Options: DENY` and `frame-ancestors 'none'` in production.
