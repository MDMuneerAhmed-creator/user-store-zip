import test from "node:test";
import assert from "node:assert/strict";
import {
  STORE_PRICING_FALLBACK,
  buildCscWhatsappMessage,
  buildCscWhatsappUrl,
} from "../src/data/csc_services.js";
import {
  ID_CARDS_SUB_CATEGORIES,
  filterIdCardsServices,
  getActiveIdCardsServices,
  getIdCardsServiceBySlug,
  getRelatedIdCardsServices,
  idCardsServicesList,
  proposedIdCardsCatalogEntries,
} from "../src/data/id_cards_services.js";
import { runUnifiedSearch } from "../src/data/search.js";
import { servicesList } from "../src/data/store.js";

test("active ID Cards services expose verified slugs and zero unpublished draft items", () => {
  const active = getActiveIdCardsServices();
  const slugs = active.map((s) => s.slug);

  assert.equal(active.length, 10);
  assert.ok(slugs.includes("new-pan-card"));
  assert.ok(slugs.includes("pan-card-correction"));
  assert.ok(slugs.includes("pan-card-reprint"));
  assert.ok(slugs.includes("new-voter-id"));
  assert.ok(slugs.includes("voter-id-correction"));
  assert.ok(slugs.includes("voter-id-address-change"));
  assert.ok(slugs.includes("e-epic-download"));
  assert.ok(slugs.includes("aadhaar-download-print"));
  assert.ok(slugs.includes("aadhaar-pvc-order"));
  assert.ok(slugs.includes("aadhaar-update-status"));

  for (const proposed of proposedIdCardsCatalogEntries) {
    assert.equal(proposed.is_active, false);
    assert.equal(proposed.verificationStatus, "pending_client_confirmation");
    assert.equal(getIdCardsServiceBySlug(proposed.slug), undefined);
    assert.equal(
      servicesList.some((s) => s.id === proposed.id || s.slug === proposed.slug),
      false,
    );
  }
});

test("every active ID Cards service satisfies schema fields, document checklist types, official portals, and safe pricing", () => {
  for (const svc of idCardsServicesList.filter((s) => s.is_active)) {
    assert.ok(svc.name.length > 0);
    assert.ok(svc.purpose.length > 0);
    assert.ok(svc.eligibility.length >= 1);
    assert.ok(svc.documentChecklist.length >= 1);
    assert.ok(svc.documentChecklist.some((d) => d.requirement === "mandatory"));
    assert.ok(svc.applicationSteps.length >= 2);
    assert.ok(svc.faqs.length >= 1);
    assert.ok(svc.officialPortal.url.startsWith("https://"));
    assert.ok(svc.charges.governmentFee.length > 0);
    assert.equal(svc.charges.storeAssistanceCharge, STORE_PRICING_FALLBACK);
    assert.ok(svc.relatedServiceSlugs.length <= 3);
  }
});

test("getIdCardsServiceBySlug resolves valid slugs and returns undefined for unknown slugs", () => {
  const pan = getIdCardsServiceBySlug("new-pan-card");
  assert.equal(pan?.name, "New PAN Card Application");
  assert.equal(getIdCardsServiceBySlug("AADHAAR-PVC-ORDER")?.slug, "aadhaar-pvc-order");
  assert.equal(getIdCardsServiceBySlug("non-existent-id"), undefined);
  assert.equal(getIdCardsServiceBySlug(""), undefined);
});

test("getRelatedIdCardsServices returns at most 3 distinct active services excluding self", () => {
  const pan = getIdCardsServiceBySlug("new-pan-card");
  assert.ok(pan);
  const related = getRelatedIdCardsServices(pan, 3);
  assert.equal(related.length, 3);
  assert.ok(related.every((r) => r.slug !== pan.slug && r.is_active));
  assert.equal(new Set(related.map((r) => r.slug)).size, related.length);
});

test("filterIdCardsServices covers all 3 sub-categories and keyword filtering accurately", () => {
  const categoryCodes = ID_CARDS_SUB_CATEGORIES.map((c) => c.code).filter(Boolean);
  assert.deepEqual(categoryCodes, [
    "pan_cards",
    "voter_id",
    "aadhaar_ids",
  ]);

  assert.equal(filterIdCardsServices("pan_cards", "").length, 3);
  assert.equal(filterIdCardsServices("voter_id", "").length, 4);
  assert.equal(filterIdCardsServices("aadhaar_ids", "").length, 3);

  const aadhaarSearch = filterIdCardsServices("", "aadhaar");
  assert.ok(aadhaarSearch.length >= 1);
  assert.equal(aadhaarSearch[0].slug, "aadhaar-download-print");

  const empty = filterIdCardsServices("pan_cards", "nonexistentterm");
  assert.equal(empty.length, 0);
});

test("WhatsApp assistance CTA generates prefilled message for ID Cards services", () => {
  const msg = buildCscWhatsappMessage("New PAN Card Application");
  assert.equal(
    msg,
    "Hello User Store,\n\nI would like assistance with New PAN Card Application.\n\nPlease provide information about the required documents, applicable charges and application procedure.\n\nThank you.",
  );

  const url = buildCscWhatsappUrl("918099299492", "New PAN Card Application");
  assert.ok(url.startsWith("https://wa.me/918099299492?text="));
  assert.equal(decodeURIComponent(url.split("?text=")[1]), msg);
});

test("unified global search accurately ranks all required PAN, Voter & ID Cards keywords with unique IDs", () => {
  const pan = runUnifiedSearch("PAN");
  assert.equal(pan.services[0]?.category.code, "id_cards");
  assert.ok(pan.services.some((s) => s.slug === "new-pan-card"));

  const voter = runUnifiedSearch("Voter ID");
  assert.equal(voter.services[0]?.category.code, "id_cards");
  assert.ok(voter.services.some((s) => s.slug === "new-voter-id"));

  const epic = runUnifiedSearch("e-EPIC");
  assert.equal(epic.services[0]?.slug, "e-epic-download");

  const aadhaar = runUnifiedSearch("Aadhaar");
  assert.ok(aadhaar.services.some((s) => s.slug === "aadhaar-download-print"));
  assert.ok(aadhaar.services.some((s) => s.slug === "aadhaar-pvc-order"));

  const pvc = runUnifiedSearch("PVC card");
  assert.ok(pvc.services.some((s) => s.slug === "aadhaar-pvc-order"));

  const ids = servicesList.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
});
