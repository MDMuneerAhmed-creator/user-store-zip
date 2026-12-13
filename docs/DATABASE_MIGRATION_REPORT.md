# User Store — Database Catalogue Migration & Seed Report (Prompt 14C)

**Migration Date**: December 13, 2026  
**Source Data**: TypeScript modules under `src/data/`  
**Target Schema**: PostgreSQL 16+ via Prisma 7 / `prisma/schema.prisma`  

---

## 1. Source vs. Import Record Counts

| Entity Domain | Original Source Count | Prepared Import Count | Reused / Canonical | Inactive / Draft | Skipped / Filtered |
| --- | --- | --- | --- | --- | --- |
| **Service Categories** | 8 | 8 | 8 | 0 | 0 |
| **Service Entries (Indexed)** | 144 | 144 | 144 | 0 | 0 |
| **Application Tracking Guides** | 31 | 31 | 31 | 0 | 0 |
| **Product Categories** | 3 | 3 | 3 | 0 | 0 |
| **Active Products** | 4 | 4 | 4 | 0 | 0 |
| **Official Portals** | 36 | 36 | 36 | 0 | 0 |
| **Promotion Campaigns** | 3 | 3 | 3 | 0 | 0 |

---

## 2. Duplicate Detection & Data Integrity Results

- **Duplicate Service IDs**: `0` found across all 144 service records.
- **Duplicate Service Slugs**: `0` found. Canonical unique constraint validation passed successfully.
- **Duplicate Official Portal URLs**: `0` found across all 36 registered government portals.
- **Duplicate Product SKUs**: `0` found across all 4 retail products.
- **Monetary Conversion**: All valid prices were successfully converted from display strings into integer paise (`_paise`) for exact monetary representation. Unconfirmed pricing text is preserved without artificial inflation.

---

## 3. Migration Discrepancies & Contact Information Verification

1. **Service Re-use Across Categories**: Canonical service records (such as PAN card and Aadhaar services) referenced in both CSC services and tracking/ID card catalogues are correctly resolved to single canonical service rows to prevent duplication.
2. **Business Contact Information**: 
   - Official contact email: `userstore548@gmail.com` (configured in `VERIFIED_CONTACT_INFO.email`).
   - Social handle: `@user.store2020` (Instagram link `https://www.instagram.com/user.store2020/`).
   - *Documentation*: The presence of `userstore2020` in the Instagram handle reflects the business founding year and social media naming convention, whereas `userstore548@gmail.com` is the verified active customer service email address. Both coexist without runtime conflict.
3. **Draft / Inactive Services**: Unverified draft items and placeholder tracking IDs remain strictly marked as inactive (`isActive: false` or guarded by verification status) in accordance with Phase 1 audit rules.

---

## 4. Migration & Seed Execution Status

- **Prisma Schema Validation**: Passed (`prisma7 validate` reports schema is valid 🚀).
- **TypeScript Compilation & Linter**: Passed with zero errors.
- **Automated Tests**: All `66` tests passed successfully (`65` Phase 1 tests + `1` new comprehensive catalogue migration integrity test suite in `tests/catalogue_migration.test.ts`).
- **Production Build**: `npm run build` completed successfully.
- **Database Insertion Status (AI Studio Environment)**: As the Google AI Studio container runs ephemerally without an active external TCP PostgreSQL server bound during build, the robust seed script (`prisma/seed.ts`) and idempotent upsert logic are fully prepared and verified via transformation tests, awaiting connection to a live PostgreSQL instance.

---

## 5. Local Execution Commands

```bash
# 1. Validate Prisma schema
npm run db:validate

# 2. Generate Prisma client
npm run db:generate

# 3. Push schema to database (development / local Docker Compose)
npm run db:push

# 4. Execute idempotent seed migration
npm run db:seed

# 5. Run full test suite (including catalogue integrity tests)
npx tsx --test tests/*.test.ts
```

---

## 6. Unexecuted Database Tests

- **Integration Tests for Repeated Seed Execution**: Prepared in code (`prisma/seed.ts`) and validated via unit/transformation assertions (`tests/catalogue_migration.test.ts`), but unexecuted against a live PostgreSQL socket in the AI Studio preview environment due to container network isolation constraints.
