import test from "node:test";
import assert from "node:assert/strict";
import {
  PRINTING_SUB_CATEGORIES,
  filterPrintingServices,
  getActivePrintingServices,
  getPrintingServiceBySlug,
  getRelatedPrintingServices,
  printingServicesList,
  proposedPrintingCatalogEntries,
} from "../src/data/printing_services.js";
import { runUnifiedSearch } from "../src/data/search.js";
import { servicesList } from "../src/data/store.js";

test("active printing services expose verified slugs and zero unpublished proposed items", () => {
  const active = getActivePrintingServices();
  const slugs = active.map((s) => s.slug);

  assert.equal(active.length, 12);
  assert.ok(slugs.includes("black-white-printing"));
  assert.ok(slugs.includes("colour-printing"));
  assert.ok(slugs.includes("pdf-document-printing"));
  assert.ok(slugs.includes("passport-photo-printing"));
  assert.ok(slugs.includes("black-white-photocopy"));
  assert.ok(slugs.includes("colour-photocopy"));
  assert.ok(slugs.includes("document-scanning"));
  assert.ok(slugs.includes("document-lamination"));
  assert.ok(slugs.includes("id-card-lamination"));
  assert.ok(slugs.includes("spiral-binding"));
  assert.ok(slugs.includes("document-formatting"));
  assert.ok(slugs.includes("resume-formatting"));

  for (const proposed of proposedPrintingCatalogEntries) {
    assert.equal(proposed.is_active, false);
    assert.equal(proposed.verificationStatus, "pending_client_confirmation");
    assert.equal(getPrintingServiceBySlug(proposed.slug), undefined);
    assert.equal(
      servicesList.some((s) => s.id === proposed.id || s.slug === proposed.slug),
      false,
    );
  }
});

test("every active printing service satisfies schema fields and document checklists", () => {
  for (const svc of printingServicesList.filter((s) => s.is_active)) {
    assert.ok(svc.name.length > 0);
    assert.ok(svc.purpose.length > 0);
    assert.ok(svc.eligibility.length >= 1);
    assert.ok(svc.applicationSteps.length >= 2);
    assert.ok(svc.faqs.length >= 1);
    assert.ok(svc.charges.storeAssistanceCharge.length > 0);
  }
});

test("getPrintingServiceBySlug resolves valid slugs and returns undefined for unknown slugs", () => {
  const printSvc = getPrintingServiceBySlug("black-white-printing");
  assert.equal(printSvc?.name, "Black-and-White Printing");
  assert.equal(getPrintingServiceBySlug("COLOUR-PRINTING")?.slug, "colour-printing");
  assert.equal(getPrintingServiceBySlug("non-existent-print"), undefined);
  assert.equal(getPrintingServiceBySlug(""), undefined);
});

test("getRelatedPrintingServices returns at most 3 distinct active services excluding self", () => {
  const svc = getPrintingServiceBySlug("black-white-printing");
  assert.ok(svc);
  const related = getRelatedPrintingServices(svc, 3);
  assert.equal(related.length, 3);
  assert.ok(related.every((r) => r.slug !== svc.slug && r.is_active));
  assert.equal(new Set(related.map((r) => r.slug)).size, related.length);
});

test("filterPrintingServices covers all 4 sub-categories and keyword filtering accurately", () => {
  const categoryCodes = PRINTING_SUB_CATEGORIES.map((c) => c.code).filter(Boolean);
  assert.deepEqual(categoryCodes, [
    "printing",
    "photocopy_scanning",
    "binding_lamination",
    "document_assistance",
  ]);

  assert.equal(filterPrintingServices("printing", "").length, 4);
  assert.equal(filterPrintingServices("photocopy_scanning", "").length, 3);
  assert.equal(filterPrintingServices("binding_lamination", "").length, 3);
  assert.equal(filterPrintingServices("document_assistance", "").length, 2);

  const scanSearch = filterPrintingServices("", "scanning");
  assert.ok(scanSearch.length >= 1);
  assert.equal(scanSearch[0].slug, "document-scanning");

  const empty = filterPrintingServices("printing", "nonexistentterm");
  assert.equal(empty.length, 0);
});

test("unified global search accurately ranks all required printing and xerox keywords with unique IDs", () => {
  const xerox = runUnifiedSearch("xerox");
  assert.equal(xerox.services[0]?.category.code, "xerox");

  const printout = runUnifiedSearch("printout");
  assert.ok(printout.services.some((s) => s.slug === "black-white-printing"));

  const photocopy = runUnifiedSearch("photocopy");
  assert.ok(photocopy.services.some((s) => s.slug === "black-white-photocopy"));

  const lamination = runUnifiedSearch("lamination");
  assert.ok(lamination.services.some((s) => s.slug === "document-lamination"));

  const binding = runUnifiedSearch("spiral binding");
  assert.ok(binding.services.some((s) => s.slug === "spiral-binding"));

  const photo = runUnifiedSearch("passport photo");
  assert.ok(photo.services.some((s) => s.slug === "passport-photo-printing"));

  const resume = runUnifiedSearch("resume");
  assert.ok(resume.services.some((s) => s.slug === "resume-formatting"));

  const ids = servicesList.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
});
