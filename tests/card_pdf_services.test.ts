import test from "node:test";
import assert from "node:assert/strict";
import {
  CARD_PDF_SUB_CATEGORIES,
  filterCardPdfServices,
  getActiveCardPdfServices,
  getCardPdfServiceBySlug,
  getRelatedCardPdfServices,
  cardPdfServicesList,
  proposedCardPdfCatalogEntries,
} from "../src/data/card_pdf_services.js";
import { runUnifiedSearch } from "../src/data/search.js";
import { servicesList } from "../src/data/store.js";

test("active Card & PDF services expose verified slugs and zero unpublished draft items", () => {
  const active = getActiveCardPdfServices();
  const slugs = active.map((s) => s.slug);

  assert.equal(active.length, 19);
  assert.ok(slugs.includes("pan-card-pdf-download"));
  assert.ok(slugs.includes("aadhaar-card-pdf-download"));
  assert.ok(slugs.includes("voter-id-pdf-download"));
  assert.ok(slugs.includes("ayushman-card-download"));
  assert.ok(slugs.includes("ration-card-download"));
  assert.ok(slugs.includes("driving-licence-download"));
  assert.ok(slugs.includes("rc-download"));
  assert.ok(slugs.includes("income-certificate-download"));
  assert.ok(slugs.includes("caste-certificate-download"));
  assert.ok(slugs.includes("residence-certificate-download"));
  assert.ok(slugs.includes("birth-certificate-download"));
  assert.ok(slugs.includes("death-certificate-download"));
  assert.ok(slugs.includes("pdf-conversion"));
  assert.ok(slugs.includes("pdf-merging"));
  assert.ok(slugs.includes("pdf-compression"));
  assert.ok(slugs.includes("pdf-splitting"));
  assert.ok(slugs.includes("image-to-pdf"));
  assert.ok(slugs.includes("pdf-to-image"));
  assert.ok(slugs.includes("digital-document-printing"));

  for (const proposed of proposedCardPdfCatalogEntries) {
    assert.equal(proposed.is_active, false);
    assert.equal(proposed.verificationStatus, "pending_client_confirmation");
    assert.equal(getCardPdfServiceBySlug(proposed.slug), undefined);
    assert.equal(
      servicesList.some((s) => s.id === proposed.id || s.slug === proposed.slug),
      false,
    );
  }
});

test("every active Card & PDF service satisfies schema fields and official authorities", () => {
  for (const svc of cardPdfServicesList.filter((s) => s.is_active)) {
    assert.ok(svc.name.length > 0);
    assert.ok(svc.purpose.length > 0);
    assert.ok(svc.officialAuthority.length > 0);
    assert.ok(svc.charges.storeAssistanceCharge.length > 0);
  }
});

test("getCardPdfServiceBySlug resolves valid slugs and returns undefined for unknown slugs", () => {
  const svc = getCardPdfServiceBySlug("ayushman-card-download");
  assert.equal(svc?.name, "Ayushman Card Download");
  assert.equal(getCardPdfServiceBySlug("PDF-MERGING")?.slug, "pdf-merging");
  assert.equal(getCardPdfServiceBySlug("non-existent-card-pdf"), undefined);
  assert.equal(getCardPdfServiceBySlug(""), undefined);
});

test("getRelatedCardPdfServices returns at most 3 distinct active services excluding self", () => {
  const svc = getCardPdfServiceBySlug("ayushman-card-download");
  assert.ok(svc);
  const related = getRelatedCardPdfServices(svc, 3);
  assert.equal(related.length, 3);
  assert.ok(related.every((r) => r.slug !== svc.slug && r.is_active));
  assert.equal(new Set(related.map((r) => r.slug)).size, related.length);
});

test("filterCardPdfServices covers all 4 sub-categories and keyword filtering accurately", () => {
  const categoryCodes = CARD_PDF_SUB_CATEGORIES.map((c) => c.code).filter(Boolean);
  assert.deepEqual(categoryCodes, [
    "identity_downloads",
    "transport_downloads",
    "certificate_downloads",
    "pdf_digital_services",
  ]);

  assert.equal(filterCardPdfServices("identity_downloads", "").length, 5);
  assert.equal(filterCardPdfServices("transport_downloads", "").length, 2);
  assert.equal(filterCardPdfServices("certificate_downloads", "").length, 5);
  assert.equal(filterCardPdfServices("pdf_digital_services", "").length, 7);

  const ayushmanSearch = filterCardPdfServices("", "ayushman");
  assert.ok(ayushmanSearch.length >= 1);
  assert.equal(ayushmanSearch[0].slug, "ayushman-card-download");

  const empty = filterCardPdfServices("identity_downloads", "nonexistentterm");
  assert.equal(empty.length, 0);
});

test("unified global search accurately ranks all required card and pdf keywords with unique IDs and zero duplicates", () => {
  const ayushman = runUnifiedSearch("Ayushman card");
  assert.equal(ayushman.services[0]?.slug, "ayushman-card-download");

  const ration = runUnifiedSearch("Ration card");
  assert.equal(ration.services[0]?.slug, "ration-card-download");

  const birth = runUnifiedSearch("Birth certificate");
  assert.equal(birth.services[0]?.slug, "birth-certificate-download");

  const merge = runUnifiedSearch("PDF merging");
  assert.equal(merge.services[0]?.slug, "pdf-merging");

  const compress = runUnifiedSearch("Compress PDF");
  assert.equal(compress.services[0]?.slug, "pdf-compression");

  const ids = servicesList.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
});
