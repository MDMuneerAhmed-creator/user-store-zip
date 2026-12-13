import test from "node:test";
import assert from "node:assert/strict";
import {
  AGRICULTURE_SAFETY_NOTICE,
  AGRICULTURE_SUB_CATEGORIES,
  agricultureServicesList,
  buildAgricultureWhatsappMessage,
  filterAgricultureServices,
  getActiveAgricultureServices,
  getAgricultureServiceBySlug,
  getRelatedAgricultureServices,
} from "../src/data/agriculture_services.js";
import { OFFICIAL_PORTALS_REGISTRY } from "../src/data/official_portals.js";
import { runUnifiedSearch } from "../src/data/search.js";
import { servicesList } from "../src/data/store.js";

test("active Agriculture & Farmer Support services expose verified slugs and zero unpublished draft items", () => {
  const active = getActiveAgricultureServices();
  const slugs = active.map((s) => s.slug);
  const drafts = agricultureServicesList.filter((s) => !s.is_active);

  assert.equal(active.length, 35);
  assert.equal(drafts.length, 3);

  // PM-KISAN Services (6)
  assert.ok(slugs.includes("pm-kisan-registration"));
  assert.ok(slugs.includes("pm-kisan-beneficiary-status"));
  assert.ok(slugs.includes("pm-kisan-ekyc"));
  assert.ok(slugs.includes("pm-kisan-correction"));
  assert.ok(slugs.includes("pm-kisan-beneficiary-list"));
  assert.ok(slugs.includes("pm-kisan-installment-status"));

  // Crop Insurance (4)
  assert.ok(slugs.includes("pmfby-registration"));
  assert.ok(slugs.includes("crop-insurance-status"));
  assert.ok(slugs.includes("crop-insurance-claim-status"));
  assert.ok(slugs.includes("crop-loss-reporting"));

  // Farmer Registration (4)
  assert.ok(slugs.includes("farmer-id-registration"));
  assert.ok(slugs.includes("farmer-registry-assistance"));
  assert.ok(slugs.includes("farmer-registration-status"));
  assert.ok(slugs.includes("farmer-profile-correction"));

  // Agricultural Finance (3)
  assert.ok(slugs.includes("kisan-credit-card"));
  assert.ok(slugs.includes("kisan-credit-card-renewal"));
  assert.ok(slugs.includes("agricultural-credit-schemes"));

  // Land Records & Documents (6)
  assert.ok(slugs.includes("jamabandi-download"));
  assert.ok(slugs.includes("dharitree-land-records"));
  assert.ok(slugs.includes("land-ownership-records"));
  assert.ok(slugs.includes("land-mutation-guidance"));
  assert.ok(slugs.includes("land-revenue-payment"));
  assert.ok(slugs.includes("land-record-correction"));

  // Agricultural Subsidies (4)
  assert.ok(slugs.includes("agricultural-equipment-subsidy"));
  assert.ok(slugs.includes("farm-mechanization-assistance"));
  assert.ok(slugs.includes("irrigation-subsidy-guidance"));
  assert.ok(slugs.includes("agricultural-subsidy-status"));

  // Soil & Crop Support (4)
  assert.ok(slugs.includes("soil-health-card"));
  assert.ok(slugs.includes("soil-testing-information"));
  assert.ok(slugs.includes("crop-advisory-information"));
  assert.ok(slugs.includes("agricultural-market-prices"));

  // Assam Farmer Welfare Schemes (4)
  assert.ok(slugs.includes("assam-agricultural-welfare-scheme"));
  assert.ok(slugs.includes("assam-agri-dept-schemes"));
  assert.ok(slugs.includes("farmer-training-programmes"));
  assert.ok(slugs.includes("assam-farmer-subsidy-schemes"));

  // Drafts strictly excluded from active lookups and unified store
  for (const draft of drafts) {
    assert.equal(draft.is_active, false);
    assert.equal(draft.clientConfirmationStatus, "proposed_draft");
    assert.equal(getAgricultureServiceBySlug(draft.slug), undefined);
    assert.equal(
      servicesList.some((s) => s.id === draft.id || s.slug === draft.slug),
      false,
    );
  }
});

test("every active Agriculture service satisfies schema, Assam applicability, availability status, pricing, and portal integrity", () => {
  const portalUrls = new Set(OFFICIAL_PORTALS_REGISTRY.map((p) => p.url));

  for (const svc of getActiveAgricultureServices()) {
    assert.ok(svc.name.length > 0);
    assert.ok(svc.purpose.length > 0);
    assert.ok(svc.officialAuthority.length > 0);
    assert.ok(svc.geographicalApplicability.length > 0);
    assert.ok(
      [
        "Currently Available",
        "Seasonally Available",
        "Temporarily Closed",
        "Under Verification",
        "Discontinued",
      ].includes(svc.schemeAvailabilityStatus),
    );
    assert.ok(svc.eligibility.length > 0);
    assert.ok(svc.preparationRequirements.length > 0);
    assert.ok(svc.preparationSummary.length > 0);
    assert.ok(svc.assistanceSteps.length > 0);
    assert.ok(svc.charges.officialFee.length > 0);
    assert.ok(svc.charges.storeAssistanceCharge.length > 0);
    assert.ok(svc.faqs.length > 0);
    assert.ok(svc.officialPortalRef);
    assert.ok(portalUrls.has(svc.officialPortalRef.url), `Missing portal in registry: ${svc.officialPortalRef.url}`);
  }

  assert.ok(AGRICULTURE_SAFETY_NOTICE.includes("Never share your OTP"));
});

test("getAgricultureServiceBySlug resolves valid slugs, canonical alias, and returns undefined for unknown slugs", () => {
  const pmKisan = getAgricultureServiceBySlug("pm-kisan-registration");
  assert.equal(pmKisan?.id, 7);
  assert.equal(pmKisan?.name, "PM-KISAN New Registration Assistance");

  const alias = getAgricultureServiceBySlug("pm-kisan-new-registration");
  assert.equal(alias?.slug, "pm-kisan-registration");

  const jamabandi = getAgricultureServiceBySlug("JAMABANDI-DOWNLOAD");
  assert.equal(jamabandi?.slug, "jamabandi-download");

  assert.equal(getAgricultureServiceBySlug("non-existent-agri-service"), undefined);
  assert.equal(getAgricultureServiceBySlug(""), undefined);
});

test("getRelatedAgricultureServices returns at most 3 distinct active services excluding self", () => {
  const svc = getAgricultureServiceBySlug("pm-kisan-registration");
  assert.ok(svc);
  const related = getRelatedAgricultureServices(svc, 3);
  assert.equal(related.length, 3);
  assert.ok(related.every((r) => r.slug !== svc.slug && r.is_active));
  assert.equal(new Set(related.map((r) => r.slug)).size, related.length);
});

test("filterAgricultureServices covers all 8 sub-categories and keyword search accurately", () => {
  const categoryCodes = AGRICULTURE_SUB_CATEGORIES.map((c) => c.code).filter(Boolean);
  assert.deepEqual(categoryCodes, [
    "pm_kisan_services",
    "crop_insurance",
    "farmer_registration",
    "agricultural_finance",
    "land_records",
    "agricultural_subsidies",
    "soil_crop_support",
    "assam_farmer_welfare",
  ]);

  assert.equal(filterAgricultureServices("pm_kisan_services", "").length, 6);
  assert.equal(filterAgricultureServices("crop_insurance", "").length, 4);
  assert.equal(filterAgricultureServices("farmer_registration", "").length, 4);
  assert.equal(filterAgricultureServices("agricultural_finance", "").length, 3);
  assert.equal(filterAgricultureServices("land_records", "").length, 6);
  assert.equal(filterAgricultureServices("agricultural_subsidies", "").length, 4);
  assert.equal(filterAgricultureServices("soil_crop_support", "").length, 4);
  assert.equal(filterAgricultureServices("assam_farmer_welfare", "").length, 4);

  const dharitree = filterAgricultureServices("", "dharitree");
  assert.ok(dharitree.length >= 2);

  const empty = filterAgricultureServices("pm_kisan_services", "nonexistentagriquery");
  assert.equal(empty.length, 0);
});

test("buildAgricultureWhatsappMessage generates safe prefilled enquiries without sensitive identifiers", () => {
  const pmKisanMsg = buildAgricultureWhatsappMessage("PM-KISAN Registration Assistance");
  assert.ok(pmKisanMsg.includes("Service: PM-KISAN Registration Assistance"));
  assert.ok(pmKisanMsg.includes("Please confirm the eligibility requirements"));

  const landMsg = buildAgricultureWhatsappMessage("Assam Jamabandi Download Assistance");
  assert.ok(landMsg.includes("Assam Jamabandi and land record services"));
  assert.ok(landMsg.includes("Please confirm the required documents"));

  for (const sensitive of ["aadhaar number", "pan number", "dag number", "patta number", "otp", "password", "bank account number"]) {
    assert.equal(pmKisanMsg.toLowerCase().includes(sensitive), false);
    assert.equal(landMsg.toLowerCase().includes(sensitive), false);
  }
});

test("unified global search accurately ranks all required Agriculture keywords with unique IDs and zero duplicates", () => {
  const queries: Array<[string, string]> = [
    ["PM-KISAN", "pm-kisan-registration"],
    ["Kisan Samman Nidhi", "pm-kisan-registration"],
    ["Farmer e-KYC", "pm-kisan-ekyc"],
    ["PMFBY", "pmfby-registration"],
    ["Fasal Bima", "pmfby-registration"],
    ["Farmer ID", "farmer-id-registration"],
    ["AgriStack", "farmer-id-registration"],
    ["Kisan Credit Card", "kisan-credit-card"],
    ["Jamabandi", "jamabandi-download"],
    ["Dharitree", "dharitree-land-records"],
    ["Mission Basundhara", "land-mutation-guidance"],
    ["Soil Health Card", "soil-health-card"],
    ["Mandi prices", "agricultural-market-prices"],
  ];

  for (const [q, expectedSlug] of queries) {
    const res = runUnifiedSearch(q);
    assert.ok(
      res.services.some((s) => s.slug === expectedSlug && s.category.code === "agriculture"),
      `Expected search for "${q}" to include "${expectedSlug}"`,
    );
  }

  // Reused ID 7 has no duplicate in servicesList
  const id7Services = servicesList.filter((s) => s.id === 7);
  assert.equal(id7Services.length, 1);
  assert.equal(id7Services[0]?.slug, "pm-kisan-registration");

  const ids = servicesList.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
});
