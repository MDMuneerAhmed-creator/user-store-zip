import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  APPLICATION_STATUS_GUIDE,
  TRACKING_PAGE_FAQS,
  TRACKING_SAFETY_NOTICE,
  TRACKING_SUB_CATEGORIES,
  TRACKING_UNAVAILABLE_PORTAL_MESSAGE,
  buildTrackingSelectorCatalog,
  buildTrackingWhatsappMessage,
  buildUserStoreAppliedWhatsappMessage,
  filterTrackingServices,
  getActiveTrackingServices,
  getNewTrackingServices,
  getRelatedTrackingServices,
  getTrackingServiceBySlug,
  isOfficialTrackingPortalVerified,
  proposedTrackingDraftEntries,
  trackingServicesList,
} from "../src/data/tracking_services.js";
import { OFFICIAL_PORTALS_REGISTRY } from "../src/data/official_portals.js";
import { runUnifiedSearch } from "../src/data/search.js";
import { servicesList, trackingCatalogServiceIds } from "../src/data/store.js";

test("active Application Tracking catalogue covers 6 categories, 31 confirmed services, and excludes 3 unpublished drafts", () => {
  const active = getActiveTrackingServices();
  const drafts = proposedTrackingDraftEntries;
  const slugs = active.map((s) => s.slug);

  assert.equal(trackingServicesList.every((s) => s.is_active), true);

  assert.equal(active.length, 31);
  assert.equal(drafts.length, 3);
  assert.equal(getNewTrackingServices().length, 21);

  const subCatCodes = TRACKING_SUB_CATEGORIES.map((c) => c.code).filter(Boolean);
  assert.deepEqual(subCatCodes, [
    "identity_tracking",
    "rto_tracking",
    "certificate_tracking",
    "agriculture_tracking",
    "welfare_tracking",
    "user_store_assistance",
  ]);

  assert.equal(filterTrackingServices("identity_tracking", "").length, 5);
  assert.equal(filterTrackingServices("rto_tracking", "").length, 6);
  assert.equal(filterTrackingServices("certificate_tracking", "").length, 6);
  assert.equal(filterTrackingServices("agriculture_tracking", "").length, 6);
  assert.equal(filterTrackingServices("welfare_tracking", "").length, 4);
  assert.equal(filterTrackingServices("user_store_assistance", "").length, 4);

  // Confirm key tracking slugs across categories
  for (const expectedSlug of [
    "pan-application-status",
    "pan-correction-status",
    "aadhaar-enrollment-status",
    "aadhaar-update-status",
    "voter-id-application-status",
    "learners-licence-application-status",
    "driving-licence-application-status",
    "driving-licence-renewal-status",
    "vehicle-rc-information",
    "vehicle-ownership-transfer-status",
    "vehicle-noc-status",
    "income-certificate-status",
    "caste-certificate-status",
    "residence-certificate-status",
    "birth-certificate-status",
    "death-certificate-status",
    "e-district-services",
    "pm-kisan-registration-status",
    "pm-kisan-beneficiary-status",
    "pm-kisan-installment-status",
    "farmer-registration-status",
    "crop-insurance-status",
    "crop-insurance-claim-status",
    "pension-status-assistance",
    "ayushman-card-status",
    "ration-card-status",
    "government-scheme-assistance",
    "application-status-enquiry",
    "application-delay-assistance",
    "application-rejection-guidance",
    "application-correction-assistance",
  ]) {
    assert.ok(slugs.includes(expectedSlug), `Missing active tracking slug: ${expectedSlug}`);
  }

  for (const draft of drafts) {
    assert.equal(draft.is_active, false);
    assert.equal(draft.clientConfirmationStatus, "proposed_draft");
    assert.equal(getTrackingServiceBySlug(draft.slug), undefined);
    assert.equal(
      servicesList.some((s) => s.id === draft.id || s.slug === draft.slug),
      false,
    );
  }
});

test("reused services have zero duplicates in store.ts and trackingCatalogServiceIds includes all 31 tracking IDs", () => {
  const storeIds = servicesList.map((s) => s.id);
  assert.equal(new Set(storeIds).size, storeIds.length, "servicesList IDs must be strictly unique");

  const reusedIds = [310, 210, 104, 105, 701, 705, 712, 707, 708, 620];
  for (const existingId of reusedIds) {
    assert.equal(
      servicesList.filter((s) => s.id === existingId).length,
      1,
      `Existing service ID ${existingId} must appear exactly once in servicesList`,
    );
    assert.ok(
      trackingCatalogServiceIds.has(existingId),
      `trackingCatalogServiceIds must include canonical reused ID ${existingId}`,
    );
  }
  assert.equal(trackingCatalogServiceIds.size, 31);
});

test("every official portal URL referenced in tracking services is verified in registry and unsafe portals fail safely", () => {
  const registryUrls = new Set(OFFICIAL_PORTALS_REGISTRY.map((p) => p.url));

  for (const item of getActiveTrackingServices()) {
    assert.ok(item.commonStatuses.length > 0, `${item.slug} missing commonStatuses`);
    assert.ok(item.assistanceSteps.length > 0, `${item.slug} missing assistanceSteps`);
    if (!item.isExistingReference) {
      assert.ok(item.faqs.length > 0, `${item.slug} missing faqs`);
    }
    assert.ok(item.requiredInformationOnPortal.length > 0);

    if (!item.isUserStoreDirectAssistance) {
      assert.ok(item.officialPortalRef, `${item.slug} missing officialPortalRef`);
      assert.ok(
        registryUrls.has(item.officialPortalRef.url),
        `${item.slug} portal URL not in registry: ${item.officialPortalRef.url}`,
      );
      assert.equal(
        isOfficialTrackingPortalVerified(item.officialPortalRef.url),
        true,
        `${item.slug} primary portal must be verified: ${item.officialPortalRef.url}`,
      );
    }

    for (const provider of item.trackingProviders ?? []) {
      assert.ok(
        registryUrls.has(provider.portalUrl),
        `${item.slug} provider ${provider.id} URL missing in registry: ${provider.portalUrl}`,
      );
      assert.equal(isOfficialTrackingPortalVerified(provider.portalUrl), true);
    }
  }

  // Unavailable/unverified/broken portal verification guard
  assert.equal(isOfficialTrackingPortalVerified(""), false);
  assert.equal(isOfficialTrackingPortalVerified("https://unverified-example.invalid/"), false);
  assert.ok(TRACKING_UNAVAILABLE_PORTAL_MESSAGE.includes("Contact User Store for assistance"));
});

test("selector catalog builds multi-provider options for PAN, Certificates, and Ration Card without duplicates", () => {
  const catalog = buildTrackingSelectorCatalog("918099299492");
  assert.equal(catalog.length, 31);

  const panTrack = catalog.find((c) => c.slug === "pan-application-status");
  assert.ok(panTrack);
  assert.deepEqual(
    panTrack.providers.map((p) => p.id),
    ["protean", "utiitsl", "incometax_epan"],
  );
  assert.ok(panTrack.providers.every((p) => p.portalAvailable));

  const birthTrack = catalog.find((c) => c.slug === "birth-certificate-status");
  assert.ok(birthTrack);
  assert.deepEqual(
    birthTrack.providers.map((p) => p.id),
    ["assam_sewasetu", "crs_india"],
  );

  const rationTrack = catalog.find((c) => c.slug === "ration-card-status");
  assert.ok(rationTrack);
  assert.deepEqual(
    rationTrack.providers.map((p) => p.id),
    ["assam_fcsca", "nfsa_national"],
  );

  const directAssist = catalog.find((c) => c.slug === "application-status-enquiry");
  assert.ok(directAssist);
  assert.equal(directAssist.isUserStoreDirectAssistance, true);
  assert.equal(directAssist.portalAvailable, false);
});

test("getRelatedTrackingServices returns at most 3 distinct active items and filterTrackingServices handles keywords", () => {
  const pan = getTrackingServiceBySlug("pan-application-status");
  assert.ok(pan);
  const related = getRelatedTrackingServices(pan, 3);
  assert.equal(related.length, 3);
  assert.ok(related.every((r) => r.slug !== pan.slug && r.is_active));

  const vahanMatches = filterTrackingServices("rto_tracking", "vahan");
  assert.ok(vahanMatches.length >= 2);
  assert.equal(filterTrackingServices("identity_tracking", "nonexistenttrackterm").length, 0);
});

test("privacy safety notice, WhatsApp helpers, status guide, FAQs, and track.ejs contain zero sensitive identifier prompts", () => {
  assert.ok(TRACKING_SAFETY_NOTICE.includes("User Store does not collect sensitive tracking information"));
  assert.ok(APPLICATION_STATUS_GUIDE.length >= 6);
  assert.ok(TRACKING_PAGE_FAQS.length >= 4);

  const svcMsg = buildTrackingWhatsappMessage("PAN Card Application Status");
  const appliedMsg = buildUserStoreAppliedWhatsappMessage();
  assert.ok(svcMsg.includes("Application Type:"));
  assert.ok(appliedMsg.includes("I applied for a service through User Store"));

  const forbiddenTerms = [
    "enter your pan",
    "enter aadhaar",
    "enter application id",
    "enter dob",
    "enter otp",
    "mobile number:",
    "ustrakereference",
    "ustrackreference",
  ];
  for (const msg of [svcMsg, appliedMsg]) {
    const lower = msg.toLowerCase();
    for (const term of forbiddenTerms) {
      assert.equal(lower.includes(term), false, `Message leaked sensitive prompt "${term}"`);
    }
  }

  const trackViewPath = path.resolve(process.cwd(), "views/services/track.ejs");
  const trackHtml = fs.readFileSync(trackViewPath, "utf8");
  assert.equal(trackHtml.includes("usTrackReference"), false, "Legacy reference input must be removed");
  assert.equal(trackHtml.includes("Enter Application ID"), false);
  assert.equal(trackHtml.includes("type=\"password\""), false);
});

test("unified global search finds tracking topics across new and canonical reused tracking IDs", () => {
  const queries: Array<[string, number]> = [
    ["PAN status", 801],
    ["Voter ID status", 804],
    ["Driving licence status", 806],
    ["Birth certificate status", 813],
    ["Ayushman card status", 816],
    ["Ration card status", 817],
    ["Application delay", 819],
    ["Aadhaar update status", 310],
    ["PM-KISAN status", 701],
  ];

  for (const [query, expectedId] of queries) {
    const res = runUnifiedSearch(query);
    assert.ok(
      res.services.some((s) => s.id === expectedId && trackingCatalogServiceIds.has(s.id)),
      `Search for "${query}" must match tracking catalogue ID ${expectedId}`,
    );
  }
});
