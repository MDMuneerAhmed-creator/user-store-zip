import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ejs from "ejs";
import {
  CONTACT_ENQUIRY_CATEGORIES,
  CONTACT_PAGE_FAQS,
  CONTACT_PRIVACY_NOTICE,
  CONTACT_QUICK_LINKS,
  MAX_ENQUIRY_MESSAGE_LENGTH,
  VERIFIED_CONTACT_INFO,
  buildContactEnquiryCatalog,
  containsUnsafeMarkup,
  validateAndBuildContactWhatsapp,
} from "../src/data/contact.js";
import { servicesList, siteConfig, trackingCatalogServiceIds } from "../src/data/store.js";
import { proposedCscCatalogEntries } from "../src/data/csc_services.js";
import { proposedPrintingCatalogEntries } from "../src/data/printing_services.js";
import { proposedTrackingDraftEntries } from "../src/data/tracking_services.js";

test("VERIFIED_CONTACT_INFO matches centralized siteConfig across phone, WhatsApp, email, and Instagram", () => {
  assert.equal(siteConfig.brandName, "User Store");
  assert.equal(siteConfig.brandName, VERIFIED_CONTACT_INFO.businessName);
  assert.equal(siteConfig.phoneDisplay, "+91 8099299492");
  assert.equal(siteConfig.phoneHref, "tel:+918099299492");
  assert.equal(siteConfig.phoneDisplay, VERIFIED_CONTACT_INFO.phoneDisplay);
  assert.equal(siteConfig.whatsappNumber, "918099299492");
  assert.equal(siteConfig.whatsappUrl, "https://wa.me/918099299492");
  assert.equal(siteConfig.email, "userstore548@gmail.com");
  assert.equal(VERIFIED_CONTACT_INFO.emailHref, "mailto:userstore548@gmail.com");
  assert.equal(siteConfig.instagramHandle, "@user.store2020");
  assert.equal(siteConfig.instagramUrl, "https://www.instagram.com/user.store2020/");

  // Unverified physical address, map coordinates, and business hours must remain safely unverified
  assert.equal(VERIFIED_CONTACT_INFO.physicalAddress.verified, false);
  assert.equal(VERIFIED_CONTACT_INFO.physicalAddress.fullAddress, null);
  assert.equal(
    VERIFIED_CONTACT_INFO.physicalAddress.fallbackText,
    "Contact User Store for store location and directions.",
  );
  assert.equal(VERIFIED_CONTACT_INFO.googleMaps.verified, false);
  assert.equal(VERIFIED_CONTACT_INFO.googleMaps.destinationUrl, null);
  assert.equal(VERIFIED_CONTACT_INFO.googleMaps.embedUrl, null);
  assert.equal(VERIFIED_CONTACT_INFO.businessHours.verified, false);
  assert.equal(
    VERIFIED_CONTACT_INFO.businessHours.fallbackText,
    "Contact User Store to confirm today's opening hours.",
  );

  // Only confirmed social link(s)
  assert.equal(VERIFIED_CONTACT_INFO.socialLinks.length, 1);
  assert.equal(VERIFIED_CONTACT_INFO.socialLinks[0].id, "instagram");
  assert.equal(VERIFIED_CONTACT_INFO.socialLinks[0].verified, true);
});

test("buildContactEnquiryCatalog covers 11 categories, dynamically populates active services, and excludes unpublished drafts", () => {
  const catalog = buildContactEnquiryCatalog(servicesList, trackingCatalogServiceIds);
  assert.equal(catalog.length, 11);
  assert.deepEqual(
    catalog.map((c) => c.label),
    [
      "General Enquiry",
      "Online Store",
      "CSC Government Services",
      "Driving Licence & RTO",
      "PAN, Voter & ID Cards",
      "Xerox & Printing",
      "Online Card & PDF Centre",
      "Banking & Utility Help",
      "Agriculture & Farmer Support",
      "Application Tracking",
      "Other Assistance",
    ],
  );

  const trackingCat = catalog.find((c) => c.code === "tracking");
  assert.ok(trackingCat);
  assert.equal(trackingCat.services.length, 31);

  const printingCat = catalog.find((c) => c.code === "printing");
  assert.ok(printingCat);
  assert.ok(printingCat.services.some((s) => s.name === "Black-and-White Printing"));

  const allCatalogServiceSlugs = new Set(
    catalog.flatMap((c) => c.services.map((s) => s.slug)),
  );
  for (const draft of [
    ...proposedCscCatalogEntries,
    ...proposedPrintingCatalogEntries,
    ...proposedTrackingDraftEntries,
  ]) {
    assert.equal(draft.is_active, false);
    assert.equal(
      allCatalogServiceSlugs.has(draft.slug),
      false,
      `Unpublished draft "${draft.slug}" must not appear in Contact service dropdown`,
    );
  }
});

test("validateAndBuildContactWhatsapp formats expected WhatsApp message, omits blank service, and validates category/service/length/XSS", () => {
  const catalog = buildContactEnquiryCatalog(servicesList, trackingCatalogServiceIds);

  // Valid full enquiry matching Section 6 template
  const printing = catalog.find((c) => c.code === "printing")!;
  const bwService = printing.services.find((s) => s.name === "Black-and-White Printing")!;
  const validFull = validateAndBuildContactWhatsapp(
    {
      categoryCode: "printing",
      serviceValue: bwService.slug,
      message: "I would like to know the printing charges for 50 pages.",
    },
    catalog,
  );
  assert.equal(validFull.valid, true);
  assert.equal(
    validFull.messageText,
    [
      "Hello User Store,",
      "",
      "I would like assistance with the following enquiry.",
      "",
      "Category: Xerox & Printing",
      "Service: Black-and-White Printing",
      "Enquiry: I would like to know the printing charges for 50 pages.",
      "",
      "Please guide me on the next steps.",
      "",
      "Thank you.",
    ].join("\n"),
  );
  assert.ok(validFull.whatsappUrl?.startsWith("https://wa.me/918099299492?text="));

  // Service omitted cleanly when not selected
  const noService = validateAndBuildContactWhatsapp(
    {
      categoryCode: "general",
      message: "Query with & special ₹ symbols + 100% check?",
    },
    catalog,
  );
  assert.equal(noService.valid, true);
  assert.equal(noService.messageText?.includes("Service:"), false);
  assert.ok(noService.whatsappUrl?.includes(encodeURIComponent("₹")));

  // Invalid category rejected
  assert.equal(
    validateAndBuildContactWhatsapp({ categoryCode: "invalid_cat" }, catalog).valid,
    false,
  );
  assert.equal(
    validateAndBuildContactWhatsapp({ categoryCode: "" }, catalog).valid,
    false,
  );

  // Invalid or unpublished service rejected
  assert.equal(
    validateAndBuildContactWhatsapp(
      { categoryCode: "printing", serviceValue: "nonexistent-unpublished-service" },
      catalog,
    ).valid,
    false,
  );
  assert.equal(
    validateAndBuildContactWhatsapp(
      { categoryCode: "general", serviceValue: bwService.slug },
      catalog,
    ).valid,
    false,
  );

  // Message limit (500 OK, 501 rejected)
  assert.equal(
    validateAndBuildContactWhatsapp(
      { categoryCode: "general", message: "a".repeat(MAX_ENQUIRY_MESSAGE_LENGTH) },
      catalog,
    ).valid,
    true,
  );
  assert.equal(
    validateAndBuildContactWhatsapp(
      { categoryCode: "general", message: "a".repeat(MAX_ENQUIRY_MESSAGE_LENGTH + 1) },
      catalog,
    ).valid,
    false,
  );

  // HTML & script injection rejected
  for (const unsafe of [
    "<script>alert(1)</script>",
    '<img src=x onerror="alert(1)">',
    "javascript:alert(document.cookie)",
    "Hello <b>World</b>",
  ]) {
    assert.equal(containsUnsafeMarkup(unsafe), true);
    assert.equal(
      validateAndBuildContactWhatsapp({ categoryCode: "general", message: unsafe }, catalog).valid,
      false,
    );
  }
});

test("contact.ejs renders cleanly with verified details, fallback location/hours, collapsed FAQs, quick nav, and zero sensitive input fields", async () => {
  const catalog = buildContactEnquiryCatalog(servicesList, trackingCatalogServiceIds);
  const initial = validateAndBuildContactWhatsapp({ categoryCode: "general" }, catalog);
  const viewPath = path.resolve(process.cwd(), "views/core/contact.ejs");

  const html = await ejs.renderFile(viewPath, {
    site: siteConfig,
    currentPath: "/contact/",
    contact: VERIFIED_CONTACT_INFO,
    enquiryCatalog: catalog,
    defaultCategoryCode: "general",
    activeCategoryObj: catalog[0],
    privacyNotice: CONTACT_PRIVACY_NOTICE,
    maxMessageLength: MAX_ENQUIRY_MESSAGE_LENGTH,
    contactFaqs: CONTACT_PAGE_FAQS,
    quickLinks: CONTACT_QUICK_LINKS,
    initialWhatsappPreview: initial.messageText || "",
    initialWhatsappUrl: initial.whatsappUrl || VERIFIED_CONTACT_INFO.whatsappUrl,
    whatsappInquiryUrl: (msg: string) =>
      `https://wa.me/${VERIFIED_CONTACT_INFO.whatsappNumber}?text=${encodeURIComponent(msg)}`,
  });

  // Core copy, contact details & fallback copy
  assert.ok(html.includes(">Get in Touch<"));
  assert.ok(html.includes("tel:+918099299492"));
  assert.ok(html.includes("https://wa.me/918099299492"));
  assert.ok(html.includes("mailto:userstore548@gmail.com"));
  assert.ok(html.includes("@user.store2020"));
  assert.ok(html.includes("Contact User Store for store location and directions."));
  assert.ok(html.includes("Contact User Store to confirm today&#39;s opening hours.") || html.includes("Contact User Store to confirm today's opening hours."));
  assert.ok(html.includes(CONTACT_PRIVACY_NOTICE));

  // No unverified social media placeholders or fake open/closed status
  for (const unverified of ["facebook.com", "t.me/", "youtube.com", "linkedin.com", "Open Now"]) {
    assert.equal(html.includes(unverified), false, `Must not render unverified item "${unverified}"`);
  }

  // All 8 FAQ items present and collapsed by default
  assert.equal(CONTACT_PAGE_FAQS.length, 8);
  for (let i = 0; i < CONTACT_PAGE_FAQS.length; i++) {
    assert.ok(
      html.includes(`id="usContactFaqBtn-${i}"`),
      `Missing FAQ button usContactFaqBtn-${i}`,
    );
  }
  const faqSectionHtml = html.slice(html.indexOf('id="usContactFaqList"'));
  const expandedMatches = faqSectionHtml.match(/aria-expanded="false"/g) || [];
  assert.equal(expandedMatches.length, 8);

  // Quick links present
  for (const link of ["/services/", "/shop/", "/track/", "/services/printing/"]) {
    assert.ok(html.includes(`href="${link}"`), `Missing quick link ${link}`);
  }

  // Zero sensitive data collection fields (name, phone, email, OTP, Aadhaar, file upload)
  assert.equal(html.includes('type="file"'), false);
  assert.equal(html.includes('type="email"'), false);
  assert.equal(html.includes('type="tel"'), false);
  assert.equal(html.includes('type="password"'), false);
  assert.equal(html.includes('name="fullName"'), false);
});

test("header, footer, tracking page, service pages, and homepage support link cleanly to /contact/", () => {
  const filesToCheck = [
    "views/partials/header.ejs",
    "views/partials/footer.ejs",
    "views/services/track.ejs",
    "views/services/csc_detail.ejs",
    "views/services/csc_landing.ejs",
    "views/services/service_list.ejs",
    "views/core/home.ejs",
  ];
  for (const rel of filesToCheck) {
    const content = fs.readFileSync(path.resolve(process.cwd(), rel), "utf8");
    assert.ok(content.includes('href="/contact/"'), `Expected /contact/ navigation link in ${rel}`);
  }
});
