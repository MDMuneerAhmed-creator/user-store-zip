import test from "node:test";
import assert from "node:assert/strict";
import {
  STORE_PRICING_FALLBACK,
  buildCscWhatsappMessage,
  buildCscWhatsappUrl,
} from "../src/data/csc_services.js";
import {
  RTO_SUB_CATEGORIES,
  filterRtoServices,
  getActiveRtoServices,
  getRelatedRtoServices,
  getRtoServiceBySlug,
  proposedRtoCatalogEntries,
  rtoServicesList,
} from "../src/data/rto_services.js";
import { runUnifiedSearch } from "../src/data/search.js";
import { servicesList } from "../src/data/store.js";

test("active RTO services expose verified slugs and zero unpublished draft items", () => {
  const active = getActiveRtoServices();
  const slugs = active.map((s) => s.slug);

  assert.equal(active.length, 10);
  assert.ok(slugs.includes("learners-licence"));
  assert.ok(slugs.includes("new-driving-licence"));
  assert.ok(slugs.includes("driving-licence-renewal"));
  assert.ok(slugs.includes("duplicate-driving-licence"));
  assert.ok(slugs.includes("dl-address-change"));
  assert.ok(slugs.includes("vehicle-ownership-transfer"));
  assert.ok(slugs.includes("duplicate-rc"));
  assert.ok(slugs.includes("vehicle-noc"));
  assert.ok(slugs.includes("e-challan-assistance"));
  assert.ok(slugs.includes("vehicle-rc-information"));

  for (const proposed of proposedRtoCatalogEntries) {
    assert.equal(proposed.is_active, false);
    assert.equal(proposed.verificationStatus, "pending_client_confirmation");
    assert.equal(getRtoServiceBySlug(proposed.slug), undefined);
    assert.equal(
      servicesList.some((s) => s.id === proposed.id || s.slug === proposed.slug),
      false,
    );
  }
});

test("every active RTO service satisfies schema fields, document checklist types, official portals, and safe pricing", () => {
  for (const svc of rtoServicesList.filter((s) => s.is_active)) {
    assert.ok(svc.name.length > 0);
    assert.ok(svc.purpose.length > 0);
    assert.ok(svc.eligibility.length >= 2);
    assert.ok(svc.documentChecklist.length >= 3);
    assert.ok(svc.documentChecklist.some((d) => d.requirement === "mandatory"));
    assert.ok(svc.applicationSteps.length >= 4);
    assert.ok(svc.faqs.length >= 3);
    assert.ok(svc.officialPortal.url.startsWith("https://"));
    assert.ok(svc.charges.governmentFee.length > 0);
    assert.equal(svc.charges.storeAssistanceCharge, STORE_PRICING_FALLBACK);
    assert.ok(svc.relatedServiceSlugs.length <= 3);
  }
});

test("getRtoServiceBySlug resolves valid slugs and returns undefined for unknown slugs", () => {
  const ll = getRtoServiceBySlug("learners-licence");
  assert.equal(ll?.name, "New Learner's Licence Application");
  assert.equal(getRtoServiceBySlug("VEHICLE-NOC")?.slug, "vehicle-noc");
  assert.equal(getRtoServiceBySlug("non-existent-rto"), undefined);
  assert.equal(getRtoServiceBySlug(""), undefined);
});

test("getRelatedRtoServices returns at most 3 distinct active services excluding self", () => {
  const dl = getRtoServiceBySlug("new-driving-licence");
  assert.ok(dl);
  const related = getRelatedRtoServices(dl, 3);
  assert.equal(related.length, 3);
  assert.ok(related.every((r) => r.slug !== dl.slug && r.is_active));
  assert.equal(new Set(related.map((r) => r.slug)).size, related.length);
});

test("filterRtoServices covers all 4 sub-categories and keyword filtering accurately", () => {
  const categoryCodes = RTO_SUB_CATEGORIES.map((c) => c.code).filter(Boolean);
  assert.deepEqual(categoryCodes, [
    "learners_licence",
    "driving_licence",
    "vehicle_registration",
    "other_rto",
  ]);

  assert.equal(filterRtoServices("learners_licence", "").length, 1);
  assert.equal(filterRtoServices("driving_licence", "").length, 4);
  assert.equal(filterRtoServices("vehicle_registration", "").length, 3);
  assert.equal(filterRtoServices("other_rto", "").length, 2);

  const nocSearch = filterRtoServices("", "noc");
  assert.ok(nocSearch.length >= 1);
  assert.equal(nocSearch[0].slug, "vehicle-noc");

  const empty = filterRtoServices("driving_licence", "nonexistentterm");
  assert.equal(empty.length, 0);
});

test("WhatsApp assistance CTA generates prefilled message for RTO services", () => {
  const msg = buildCscWhatsappMessage("Driving Licence Renewal");
  assert.equal(
    msg,
    "Hello User Store,\n\nI would like assistance with Driving Licence Renewal.\n\nPlease provide information about the required documents, applicable charges and application procedure.\n\nThank you.",
  );

  const url = buildCscWhatsappUrl("918099299492", "Driving Licence Renewal");
  assert.ok(url.startsWith("https://wa.me/918099299492?text="));
  assert.equal(decodeURIComponent(url.split("?text=")[1]), msg);
});

test("unified global search accurately ranks all required Driving Licence & RTO keywords with unique IDs", () => {
  const dl = runUnifiedSearch("DL");
  assert.ok(dl.services.some((s) => s.category.code === "rto"));

  const drivingLicence = runUnifiedSearch("Driving Licence");
  assert.equal(drivingLicence.services[0]?.category.code, "rto");
  assert.ok(drivingLicence.services.some((s) => s.slug === "new-driving-licence"));
  assert.ok(drivingLicence.services.some((s) => s.slug === "driving-licence-renewal"));

  const drivingLicenseUs = runUnifiedSearch("Driving License");
  assert.equal(drivingLicenseUs.services[0]?.category.code, "rto");
  assert.ok(drivingLicenseUs.services.some((s) => s.slug === "new-driving-licence"));

  const ll = runUnifiedSearch("LL");
  assert.equal(ll.services[0]?.slug, "learners-licence");

  const learners = runUnifiedSearch("Learner's Licence");
  assert.equal(learners.services[0]?.slug, "learners-licence");

  const rc = runUnifiedSearch("RC");
  assert.ok(rc.services.some((s) => s.slug === "duplicate-rc"));
  assert.ok(rc.services.some((s) => s.slug === "vehicle-ownership-transfer"));

  const regCert = runUnifiedSearch("Registration Certificate");
  assert.equal(regCert.services[0]?.slug, "duplicate-rc");

  const rto = runUnifiedSearch("RTO");
  assert.ok(rto.services.filter((s) => s.category.code === "rto").length === 10);

  const renewal = runUnifiedSearch("Licence renewal");
  assert.equal(renewal.services[0]?.slug, "driving-licence-renewal");

  const dupDl = runUnifiedSearch("Duplicate licence");
  assert.equal(dupDl.services[0]?.slug, "duplicate-driving-licence");

  const transfer = runUnifiedSearch("Vehicle transfer");
  assert.equal(transfer.services[0]?.slug, "vehicle-ownership-transfer");

  const noc = runUnifiedSearch("NOC");
  assert.equal(noc.services[0]?.slug, "vehicle-noc");

  const challan = runUnifiedSearch("E-Challan");
  assert.equal(challan.services[0]?.slug, "e-challan-assistance");
  assert.equal(challan.services[0]?.detailHref, "/services/rto/e-challan-assistance/");

  const ids = servicesList.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
});
