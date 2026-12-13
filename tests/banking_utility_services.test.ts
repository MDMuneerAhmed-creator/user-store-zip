import test from "node:test";
import assert from "node:assert/strict";
import {
  BANKING_UTILITY_SUB_CATEGORIES,
  filterBankingUtilityServices,
  getActiveBankingUtilityServices,
  getBankingUtilityServiceBySlug,
  getRelatedBankingUtilityServices,
  bankingUtilityServicesList,
  proposedBankingUtilityCatalogEntries,
  buildBankingUtilityWhatsappMessage,
  buildBankingUtilityWhatsappUrl,
  SAFETY_NOTICE_TEXT,
} from "../src/data/banking_utility_services.js";
import { runUnifiedSearch } from "../src/data/search.js";
import { servicesList } from "../src/data/store.js";

test("active Banking & Utility services expose verified slugs and zero unpublished draft items", () => {
  const active = getActiveBankingUtilityServices();
  const slugs = active.map((s) => s.slug);

  assert.equal(active.length, 30);

  // Banking Assistance (5)
  assert.ok(slugs.includes("bank-account-opening"));
  assert.ok(slugs.includes("bank-kyc-update"));
  assert.ok(slugs.includes("bank-passbook-printing"));
  assert.ok(slugs.includes("bank-account-status"));
  assert.ok(slugs.includes("banking-service-info"));

  // Electricity Services (5)
  assert.ok(slugs.includes("electricity-bill-viewing"));
  assert.ok(slugs.includes("electricity-bill-download"));
  assert.ok(slugs.includes("electricity-bill-payment"));
  assert.ok(slugs.includes("new-electricity-connection"));
  assert.ok(slugs.includes("electricity-complaint-guidance"));

  // Mobile & DTH Services (4)
  assert.ok(slugs.includes("prepaid-mobile-recharge"));
  assert.ok(slugs.includes("postpaid-mobile-bill"));
  assert.ok(slugs.includes("dth-recharge"));
  assert.ok(slugs.includes("broadband-bill-assistance"));

  // LPG & Gas Services (4)
  assert.ok(slugs.includes("lpg-cylinder-booking"));
  assert.ok(slugs.includes("lpg-subsidy-status"));
  assert.ok(slugs.includes("new-lpg-connection"));
  assert.ok(slugs.includes("lpg-consumer-kyc"));

  // Pension Services (4)
  assert.ok(slugs.includes("jeevan-pramaan"));
  assert.ok(slugs.includes("pension-application-guidance"));
  assert.ok(slugs.includes("pension-status-assistance"));
  assert.ok(slugs.includes("atal-pension-yojana"));

  // Insurance & Financial Schemes (4)
  assert.ok(slugs.includes("jan-dhan-yojana"));
  assert.ok(slugs.includes("pmjjby-guidance"));
  assert.ok(slugs.includes("pmsby-guidance"));
  assert.ok(slugs.includes("govt-insurance-assistance"));

  // Other Utility Services (4)
  assert.ok(slugs.includes("water-bill-assistance"));
  assert.ok(slugs.includes("municipal-bill-assistance"));
  assert.ok(slugs.includes("property-tax-assistance"));
  assert.ok(slugs.includes("utility-complaint-guidance"));

  for (const proposed of proposedBankingUtilityCatalogEntries) {
    assert.equal(proposed.is_active, false);
    assert.equal(proposed.verificationStatus, "pending_client_confirmation");
    assert.equal(getBankingUtilityServiceBySlug(proposed.slug), undefined);
    assert.equal(
      servicesList.some((s) => s.id === proposed.id || s.slug === proposed.slug),
      false,
    );
  }
});

test("every active Banking & Utility service satisfies schema fields, safe pricing, and official authorities", () => {
  for (const svc of bankingUtilityServicesList.filter((s) => s.is_active)) {
    assert.ok(svc.name.length > 0);
    assert.ok(svc.purpose.length > 0);
    assert.ok(svc.officialAuthority.length > 0);
    assert.ok(svc.preparationSummary.length > 0);
    assert.ok(svc.charges.storeAssistanceCharge.length > 0);
    assert.ok(svc.assistanceSteps.length > 0);
    assert.ok(svc.faqs.length > 0);
  }
});

test("getBankingUtilityServiceBySlug resolves valid slugs and returns undefined for unknown slugs", () => {
  const svc = getBankingUtilityServiceBySlug("electricity-bill-download");
  assert.equal(svc?.name, "Electricity Bill Download");
  assert.equal(
    getBankingUtilityServiceBySlug("ELECTRICITY-BILL-PAYMENT")?.slug,
    "electricity-bill-payment",
  );
  assert.equal(getBankingUtilityServiceBySlug("non-existent-utility"), undefined);
  assert.equal(getBankingUtilityServiceBySlug(""), undefined);
});

test("getRelatedBankingUtilityServices returns at most 3 distinct active services excluding self", () => {
  const svc = getBankingUtilityServiceBySlug("electricity-bill-payment");
  assert.ok(svc);
  const related = getRelatedBankingUtilityServices(svc, 3);
  assert.equal(related.length, 3);
  assert.ok(related.every((r) => r.slug !== svc.slug && r.is_active));
  assert.equal(new Set(related.map((r) => r.slug)).size, related.length);
});

test("filterBankingUtilityServices covers all 7 sub-categories and keyword filtering accurately", () => {
  const categoryCodes = BANKING_UTILITY_SUB_CATEGORIES.map((c) => c.code).filter(Boolean);
  assert.deepEqual(categoryCodes, [
    "banking_assistance",
    "electricity_services",
    "mobile_dth_services",
    "lpg_gas_services",
    "pension_services",
    "insurance_schemes",
    "other_utilities",
  ]);

  assert.equal(filterBankingUtilityServices("banking_assistance", "").length, 5);
  assert.equal(filterBankingUtilityServices("electricity_services", "").length, 5);
  assert.equal(filterBankingUtilityServices("mobile_dth_services", "").length, 4);
  assert.equal(filterBankingUtilityServices("lpg_gas_services", "").length, 4);
  assert.equal(filterBankingUtilityServices("pension_services", "").length, 4);
  assert.equal(filterBankingUtilityServices("insurance_schemes", "").length, 4);
  assert.equal(filterBankingUtilityServices("other_utilities", "").length, 4);

  const apdclSearch = filterBankingUtilityServices("", "apdcl");
  assert.ok(apdclSearch.length >= 4);

  const empty = filterBankingUtilityServices("banking_assistance", "nonexistentqueryterm");
  assert.equal(empty.length, 0);
});

test("WhatsApp assistance CTA generates standard prefilled message without sensitive credentials", () => {
  const genericMsg = buildBankingUtilityWhatsappMessage("Electricity Bill Download");
  assert.ok(genericMsg.includes("Service: Electricity Bill Download"));
  assert.ok(!genericMsg.includes("Provider:"));

  const providerMsg = buildBankingUtilityWhatsappMessage("Electricity Bill Download", "APDCL");
  assert.ok(providerMsg.includes("Service: Electricity Bill Download"));
  assert.ok(providerMsg.includes("Provider: APDCL"));

  const url = buildBankingUtilityWhatsappUrl("918099299492", "Electricity Bill Download", "APDCL");
  assert.ok(url.startsWith("https://wa.me/918099299492?text="));

  // Confirm NO sensitive fields are ever generated
  for (const sensitive of ["password", "otp", "pin", "account number", "consumer number", "cvv"]) {
    assert.equal(genericMsg.toLowerCase().includes(sensitive), false);
    assert.equal(providerMsg.toLowerCase().includes(sensitive), false);
  }
});

test("unified global search accurately ranks all required Banking & Utility keywords with unique IDs and zero duplicates", () => {
  const apdcl = runUnifiedSearch("APDCL");
  assert.ok(apdcl.services.some((s) => s.slug === "electricity-bill-viewing" || s.slug === "electricity-bill-payment"));

  const powerBill = runUnifiedSearch("electricity bill");
  assert.ok(powerBill.services.some((s) => s.category.code === "banking"));

  const recharge = runUnifiedSearch("mobile recharge");
  assert.equal(recharge.services[0]?.slug, "prepaid-mobile-recharge");

  const dth = runUnifiedSearch("DTH recharge");
  assert.equal(dth.services[0]?.slug, "dth-recharge");

  const lpg = runUnifiedSearch("LPG cylinder booking");
  assert.equal(lpg.services[0]?.slug, "lpg-cylinder-booking");

  const jeevan = runUnifiedSearch("Jeevan Pramaan");
  assert.equal(jeevan.services[0]?.slug, "jeevan-pramaan");

  const janDhan = runUnifiedSearch("Jan Dhan");
  assert.equal(janDhan.services[0]?.slug, "jan-dhan-yojana");

  const pmjjby = runUnifiedSearch("PMJJBY");
  assert.equal(pmjjby.services[0]?.slug, "pmjjby-guidance");

  const pmsby = runUnifiedSearch("PMSBY");
  assert.equal(pmsby.services[0]?.slug, "pmsby-guidance");

  const atal = runUnifiedSearch("Atal Pension");
  assert.equal(atal.services[0]?.slug, "atal-pension-yojana");

  const water = runUnifiedSearch("water bill");
  assert.equal(water.services[0]?.slug, "water-bill-assistance");

  const propTax = runUnifiedSearch("property tax");
  assert.equal(propTax.services[0]?.slug, "property-tax-assistance");

  const ids = servicesList.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
});
