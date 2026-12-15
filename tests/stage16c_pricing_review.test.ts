process.env.USER_STORE_DISABLE_LISTEN = "1";

import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { AddressInfo } from "node:net";
import { app } from "../server.js";
import {
  APPLICATION_STATUS_CATALOG,
  APPLICATION_STATUS_ORDER,
  SYNTHETIC_ADMIN_DOCUMENT_PACKAGES,
  SYNTHETIC_ADMIN_PRICING_RECORDS,
  SYNTHETIC_PRICE_SNAPSHOT_DEMOS,
  calculateAdminMarginPaise,
  calculateCustomerPricingPaise,
  formatPaiseToInr,
  rupeesToPaise,
} from "../src/preview/pricingFixtures.js";
import { DOCUMENT_VERIFICATION_STATUS_META } from "../src/preview/applicationFixtures.js";

async function withServer(fn: (baseUrl: string) => Promise<void>): Promise<void> {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test("Stage 16C integer paise pricing math avoids floating-point errors and separates provider margin", () => {
  assert.equal(rupeesToPaise(10.05), 1005);
  assert.equal(rupeesToPaise(20.1), 2010);
  assert.equal(formatPaiseToInr(1005 + 2010), "₹30.15");

  const customer = calculateCustomerPricingPaise({
    governmentFeePaise: 3000,
    assistanceFeePaise: 7000,
    optionalTotalPaise: 4000,
    discountTotalPaise: 2000,
    taxPaise: 0,
  });
  assert.equal(customer.totalPayablePaise, 12000);
  assert.equal(formatPaiseToInr(customer.totalPayablePaise), "₹120.00");

  const margin = calculateAdminMarginPaise({
    assistanceFeePaise: 7000,
    optionalSelectedPaise: 4000,
    providerCostPaise: 1500,
    discountPaise: 2000,
  });
  assert.equal(margin.grossMarginPaise, 7500);
  assert.equal(margin.marginPercentLabel, "83%");
});

test("Stage 16C fixtures define all 12 application statuses and 3 snapshot behaviors", () => {
  assert.equal(APPLICATION_STATUS_ORDER.length, 12);
  for (const status of [
    "DRAFT",
    "PAYMENT_PENDING",
    "PAYMENT_VERIFIED",
    "UNDER_REVIEW",
    "PROCESSING",
    "ADDITIONAL_DETAILS_REQUIRED",
    "APPLIED",
    "AWAITING_APPROVAL",
    "APPROVED",
    "COMPLETED",
    "REJECTED",
    "REFUNDED",
  ] as const) {
    assert.ok(APPLICATION_STATUS_CATALOG[status].label.length > 0);
  }

  assert.ok(APPLICATION_STATUS_CATALOG.APPLIED.customerSummary !== APPLICATION_STATUS_CATALOG.COMPLETED.customerSummary);
  assert.ok(APPLICATION_STATUS_CATALOG.APPLIED.adminNote.includes("Distinct from Completed"));
  assert.ok(APPLICATION_STATUS_CATALOG.COMPLETED.adminNote.includes("Distinct from Applied"));

  const behaviors = new Set(SYNTHETIC_PRICE_SNAPSHOT_DEMOS.map((d) => d.snapshotBehavior));
  assert.ok(behaviors.has("LOCKED_EXISTING"));
  assert.ok(behaviors.has("FOLLOWS_LATEST"));
  assert.ok(behaviors.has("EXPIRED_RECALCULATION_REQUIRED"));
  assert.ok(SYNTHETIC_ADMIN_PRICING_RECORDS.length >= 4);
});

test("Stage 16C synthetic document verification metadata and admin review packages cover all review states", () => {
  for (const key of [
    "NOT_UPLOADED",
    "PENDING_VERIFICATION",
    "VERIFIED",
    "REPLACEMENT_REQUESTED",
  ] as const) {
    assert.ok(DOCUMENT_VERIFICATION_STATUS_META[key].label.length > 0);
    assert.ok(DOCUMENT_VERIFICATION_STATUS_META[key].description.length > 0);
  }

  assert.ok(SYNTHETIC_ADMIN_DOCUMENT_PACKAGES.length >= 3);
  const allDocs = SYNTHETIC_ADMIN_DOCUMENT_PACKAGES.flatMap((pkg) => pkg.documents);
  const statuses = new Set(allDocs.map((d) => d.verificationStatus));
  assert.ok(statuses.has("VERIFIED"));
  assert.ok(statuses.has("PENDING_VERIFICATION"));
  assert.ok(statuses.has("REPLACEMENT_REQUESTED"));
  assert.ok(statuses.has("MISSING"));

  for (const doc of allDocs) {
    assert.ok(doc.secureViewEndpoint.startsWith("/admin/applications/"));
    assert.ok(doc.secureDownloadEndpoint.startsWith("/admin/applications/"));
  }

  const withAck = SYNTHETIC_ADMIN_DOCUMENT_PACKAGES.find((pkg) => pkg.officialAcknowledgement !== null);
  assert.ok(withAck, "Expected at least one synthetic package with an official acknowledgement");
  assert.ok(withAck.officialAcknowledgement!.acknowledgementRef.length > 0);
});

test("Stage 16C customer review & Razorpay-ready payment summary mask identifiers and hide internal provider costs", async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/preview/apply/income-certificate-preview/`);
    assert.equal(res.status, 200);
    const html = await res.text();

    assert.ok(html.includes("Customer Instructions:"));
    assert.ok(html.includes("Applicant Details (Masked Identifier Preview)"));
    assert.ok(html.includes("US-APP-2026-1042"));
    assert.ok(html.includes("Payment Instructions"));
    assert.ok(html.includes("Refund Policy Placeholder"));
    assert.ok(html.includes("Secure Payment Information"));
    assert.ok(html.includes("Back to Application"));
    assert.ok(html.includes("Proceed to Secure Payment — Preview Disabled"));
    assert.ok(html.includes("Payment Pending"));

    // Document checklist, verification status, preview/replacement controls, and manual processing consent
    assert.ok(html.includes("Required Document Checklist &amp; Verification"));
    assert.ok(html.includes('id="usReviewDocSummaryBar"'));
    assert.ok(html.includes('id="usReviewMissingDocsBanner"'));
    assert.ok(html.includes('id="usReviewDocList"'));
    assert.ok(html.includes('id="usAppDocPreviewModal"'));
    assert.ok(html.includes("data-doc-preview"));
    assert.ok(html.includes("data-doc-browse"));
    assert.ok(html.includes('id="usReviewManualProcessingConsent"'));
    assert.ok(html.includes("Customer Consent for Authorized Manual Application Processing"));

    // Must not expose internal provider cost/margin or collect card/UPI credentials
    assert.equal(html.includes("providerCostPaise"), false);
    assert.equal(html.includes("External Provider Cost"), false);
    const step6Slice = html.split('data-step-panel="6"')[1]?.split('<!-- Step Footer Navigation -->')[0] || "";
    assert.equal(/<input\b/i.test(step6Slice), false, "Step 6 payment panel must not contain credential input fields");
  });
});

test("Stage 16C administrator pricing preview renders pricing controls, snapshot demos, document queue, and all 12 statuses", async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/preview/admin/pricing/`);
    assert.equal(res.status, 200);
    const html = await res.text();

    assert.ok(html.includes("STAGE 16C PREVIEW"));
    assert.ok(html.includes("External Provider Cost (INR — Internal Only)"));
    assert.ok(html.includes("Estimated Gross Margin (Internal Only)"));
    assert.ok(html.includes("What Customers See"));
    assert.ok(html.includes("Price Version &amp; Snapshot Demonstration"));
    assert.ok(html.includes("Applied vs. Completed Distinction"));
    assert.ok(html.includes("/static/core/css/admin-pricing.css"));
    assert.ok(html.includes("/static/core/js/admin-pricing.js"));

    // Admin document review & Stage 16F contract structure
    assert.ok(html.includes('id="usAdminDocumentQueuePanel"'));
    assert.ok(html.includes("Customer Document Review &amp; Acknowledgement Queue"));
    assert.ok(html.includes('id="usAdminAckCard"'));
    assert.ok(html.includes("Official Acknowledgement Upload (Preview)"));
    assert.ok(html.includes('id="usAdminDocViewModal"'));
    assert.ok(html.includes('id="usAdminReplaceModal"'));
    assert.ok(html.includes("Stage 16F"));

    for (const statusCode of APPLICATION_STATUS_ORDER) {
      const label = APPLICATION_STATUS_CATALOG[statusCode].label;
      assert.ok(html.includes(label), `Missing status label: ${label}`);
    }

    const realAdminRes = await fetch(`${baseUrl}/admin/`);
    assert.equal(realAdminRes.status, 501);
  });
});

test("Stage 16C preserves admin theme, footer link, and original public transitions", async () => {
  await withServer(async (baseUrl) => {
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);

    const homeHtml = await homeRes.text();
    assert.ok(homeHtml.includes('href="/admin/login/"'));

    const adminLoginRes = await fetch(`${baseUrl}/admin/login/`);
    assert.equal(adminLoginRes.status, 501);

    const adminTemplate = fs.readFileSync(
      path.join(process.cwd(), "views/admin/login.ejs"),
      "utf8"
    );

    assert.ok(adminTemplate.includes("Back to User Store"));
    assert.ok(adminTemplate.includes("Outfit"));
    assert.ok(adminTemplate.includes("@view-transition { navigation: none; }"));
    assert.equal(adminTemplate.includes("previewMode"), false);

    const siteCssRes = await fetch(`${baseUrl}/static/core/css/site.css?v=14`);
    assert.equal(siteCssRes.status, 200);

    const siteCss = await siteCssRes.text();
    assert.ok(siteCss.includes("@view-transition"));
  });
});

test("Stage 16C client scripts avoid eval, innerHTML, and browser storage PII persistence", () => {
  for (const relPath of [
    "public/static/core/js/application-form.js",
    "public/static/core/js/admin-pricing.js",
  ]) {
    const content = fs.readFileSync(path.join(process.cwd(), relPath), "utf8");
    assert.equal(/\beval\s*\(/.test(content), false, `Found eval in ${relPath}`);
    assert.equal(/new\s+Function\s*\(/.test(content), false, `Found new Function in ${relPath}`);
    assert.equal(/\.innerHTML\s*=/.test(content), false, `Found innerHTML assignment in ${relPath}`);
    assert.equal(/localStorage|sessionStorage/.test(content), false, `Found browser storage usage in ${relPath}`);
  }
});
