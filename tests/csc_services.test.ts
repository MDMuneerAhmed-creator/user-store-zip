import test from "node:test";
import assert from "node:assert/strict";
import {
  STORE_PRICING_FALLBACK,
  buildCscWhatsappMessage,
  buildCscWhatsappUrl,
  cscServicesList,
  filterCscServices,
  getActiveCscServices,
  getCscServiceBySlug,
  getRelatedCscServices,
  proposedCscCatalogEntries,
} from "../src/data/csc_services.js";
import { runUnifiedSearch } from "../src/data/search.js";
import { servicesList } from "../src/data/store.js";

test("active CSC services expose verified slugs and zero unpublished proposed items", () => {
  const active = getActiveCscServices();
  const slugs = active.map((s) => s.slug);

  assert.equal(active.length, 5);
  assert.ok(slugs.includes("income-certificate"));
  assert.ok(slugs.includes("residence-certificate"));
  assert.ok(slugs.includes("caste-certificate"));
  assert.ok(slugs.includes("e-district-services"));
  assert.ok(slugs.includes("government-scheme-assistance"));

  for (const proposed of proposedCscCatalogEntries) {
    assert.equal(proposed.is_active, false);
    assert.equal(proposed.verificationStatus, "pending_client_confirmation");
    assert.equal(getCscServiceBySlug(proposed.slug), undefined);
  }
});

test("every active CSC service satisfies required schema fields and safe pricing", () => {
  for (const svc of cscServicesList.filter((s) => s.is_active)) {
    assert.ok(svc.name.length > 0);
    assert.ok(svc.purpose.length > 0);
    assert.ok(svc.eligibility.length >= 2);
    assert.ok(svc.requiredDocuments.length >= 3);
    assert.ok(svc.applicationSteps.length >= 3);
    assert.ok(svc.faqs.length >= 5);
    assert.ok(svc.officialPortal.url.startsWith("https://"));
    assert.ok(svc.charges.governmentFee.length > 0);
    assert.equal(svc.charges.storeAssistanceCharge, STORE_PRICING_FALLBACK);
    assert.ok(svc.relatedServiceSlugs.length <= 3);
  }
});

test("getCscServiceBySlug resolves valid slugs and returns undefined for unknown slugs", () => {
  const income = getCscServiceBySlug("income-certificate");
  assert.equal(income?.name, "Income Certificate");
  assert.equal(getCscServiceBySlug("RESIDENCE-CERTIFICATE")?.slug, "residence-certificate");
  assert.equal(getCscServiceBySlug("non-existent-service"), undefined);
  assert.equal(getCscServiceBySlug(""), undefined);
});

test("getRelatedCscServices returns at most 3 distinct active services excluding self", () => {
  const income = getCscServiceBySlug("income-certificate");
  assert.ok(income);
  const related = getRelatedCscServices(income, 3);
  assert.equal(related.length, 3);
  assert.ok(related.every((r) => r.slug !== income.slug && r.is_active));
  assert.equal(new Set(related.map((r) => r.slug)).size, related.length);
});

test("filterCscServices filters by subCategory and keyword search cleanly", () => {
  const certs = filterCscServices("certificates", "");
  assert.equal(certs.length, 3);
  assert.ok(certs.every((c) => c.subCategory === "certificates"));

  const incomeOnly = filterCscServices("", "income");
  assert.equal(incomeOnly.length, 1);
  assert.equal(incomeOnly[0].slug, "income-certificate");

  const empty = filterCscServices("certificates", "nonexistentterm");
  assert.equal(empty.length, 0);
});

test("buildCscWhatsappUrl generates the exact prefilled WhatsApp message format", () => {
  const msg = buildCscWhatsappMessage("Income Certificate");
  assert.equal(
    msg,
    "Hello User Store,\n\nI would like assistance with Income Certificate.\n\nPlease provide information about the required documents, applicable charges and application procedure.\n\nThank you.",
  );

  const url = buildCscWhatsappUrl("918099299492", "Income Certificate");
  assert.ok(url.startsWith("https://wa.me/918099299492?text="));
  const decoded = decodeURIComponent(url.split("?text=")[1]);
  assert.equal(decoded, msg);
});

test("unified search integrates CSC services with accurate top ranking and zero duplicates", () => {
  const incomeRes = runUnifiedSearch("income certificate");
  assert.equal(incomeRes.services[0]?.slug, "income-certificate");
  assert.equal(incomeRes.services[0]?.detailHref, "/services/csc/income-certificate/");

  const prcRes = runUnifiedSearch("prc");
  assert.equal(prcRes.services[0]?.slug, "residence-certificate");

  const casteRes = runUnifiedSearch("caste cert");
  assert.equal(casteRes.services[0]?.slug, "caste-certificate");

  const welfareRes = runUnifiedSearch("welfare scheme");
  assert.equal(welfareRes.services[0]?.slug, "government-scheme-assistance");

  const ids = servicesList.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
});
