process.env.USER_STORE_DISABLE_LISTEN = "1";

import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { AddressInfo } from "node:net";
import { app } from "../server.js";
import { runUnifiedSearch } from "../src/data/search.js";
import { productsList, servicesList } from "../src/data/store.js";
import {
  cscServicesList,
  proposedCscCatalogEntries,
} from "../src/data/csc_services.js";
import {
  rtoServicesList,
  proposedRtoCatalogEntries,
} from "../src/data/rto_services.js";
import {
  idCardsServicesList,
  proposedIdCardsCatalogEntries,
} from "../src/data/id_cards_services.js";
import {
  printingServicesList,
  proposedPrintingCatalogEntries,
} from "../src/data/printing_services.js";
import {
  cardPdfServicesList,
  proposedCardPdfCatalogEntries,
} from "../src/data/card_pdf_services.js";
import {
  bankingUtilityServicesList,
  proposedBankingUtilityCatalogEntries,
} from "../src/data/banking_utility_services.js";
import { agricultureServicesList } from "../src/data/agriculture_services.js";
import {
  trackingServicesList,
  proposedTrackingDraftEntries,
} from "../src/data/tracking_services.js";

async function withServer(
  fn: (baseUrl: string) => Promise<void>,
): Promise<void> {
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

test("catalogue integrity: globally unique service and draft IDs and valid non-self relatedServiceSlugs", () => {
  const allActiveIds = servicesList.map((s) => s.id);
  assert.equal(
    new Set(allActiveIds).size,
    allActiveIds.length,
    "All active servicesList IDs must be globally unique",
  );

  const allDrafts = [
    ...proposedCscCatalogEntries,
    ...proposedRtoCatalogEntries,
    ...proposedIdCardsCatalogEntries,
    ...proposedPrintingCatalogEntries,
    ...proposedCardPdfCatalogEntries,
    ...proposedBankingUtilityCatalogEntries,
    ...agricultureServicesList.filter((s) => !s.is_active),
    ...proposedTrackingDraftEntries,
  ];
  const draftIds = allDrafts.map((d) => d.id);
  assert.equal(
    new Set(draftIds).size,
    draftIds.length,
    "All proposed draft IDs across all modules must be globally unique",
  );
  for (const draft of allDrafts) {
    assert.equal(draft.is_active, false);
    assert.equal(
      servicesList.some((s) => s.id === draft.id || s.slug === draft.slug),
      false,
      `Inactive draft ${draft.slug} (${draft.id}) must never enter servicesList`,
    );
  }

  const modules = [
    { name: "csc", list: cscServicesList },
    { name: "rto", list: rtoServicesList },
    { name: "id_cards", list: idCardsServicesList },
    { name: "printing", list: printingServicesList },
    { name: "card_pdf", list: cardPdfServicesList },
    { name: "banking_utility", list: bankingUtilityServicesList },
    { name: "agriculture", list: agricultureServicesList },
    { name: "tracking", list: trackingServicesList },
  ];

  for (const mod of modules) {
    const activeSlugs = new Set(
      mod.list.filter((s) => s.is_active).map((s) => s.slug),
    );
    for (const svc of mod.list.filter((s) => s.is_active)) {
      for (const rel of svc.relatedServiceSlugs) {
        assert.notEqual(
          rel,
          svc.slug,
          `${mod.name}:${svc.slug} must not reference itself in relatedServiceSlugs`,
        );
        assert.ok(
          activeSlugs.has(rel),
          `${mod.name}:${svc.slug} references missing or inactive related slug "${rel}"`,
        );
      }
    }
  }
});

test("global search returns accurate results for all 14 core queries and excludes inactive drafts", () => {
  const requiredQueries = [
    "PAN",
    "Aadhaar",
    "RC",
    "DL",
    "driving license",
    "driving licence",
    "farmer",
    "PM Kisan",
    "printing",
    "Xerox",
    "PDF",
    "electricity",
    "voter",
    "passport photo",
  ];

  for (const q of requiredQueries) {
    const result = runUnifiedSearch(q);
    assert.ok(
      result.services.length > 0,
      `Expected search "${q}" to return at least 1 active service`,
    );
    assert.ok(
      result.services.every((s) => s.is_active),
      `Search "${q}" must only return active services`,
    );
  }

  // Licence/license spelling normalization parity
  const dlBritish = runUnifiedSearch("driving licence");
  const dlAmerican = runUnifiedSearch("driving license");
  assert.equal(dlBritish.services[0]?.slug, dlAmerican.services[0]?.slug);

  // Inactive draft query must never leak unpublished entries
  const draftSearch = runUnifiedSearch("Micro-ATM");
  assert.equal(
    draftSearch.services.some((s) => s.slug === "micro-atm-service"),
    false,
  );
});

test("isPortalActionAvailable allows verified portals & internal paths while blocking unverified/unsafe URLs", () => {
  const fn = app.locals.isPortalActionAvailable as (url?: string) => boolean;
  assert.equal(fn("https://voters.eci.gov.in/"), true);
  assert.equal(
    fn("https://onlineservices.proteantech.in/paam/ReprintPAN.html"),
    true,
  );
  assert.equal(fn("/services/printing/"), true);
  assert.equal(fn("https://wa.me/918099299492?text=Hi"), true);
  assert.equal(fn("https://unverified-example.invalid/"), false);
  assert.equal(fn("javascript:alert(1)"), false);
  assert.equal(fn(""), false);
});

test("HTTP integration: Card & PDF routing, active nav state, security headers, SEO endpoints, shop sorting & error handling", async () => {
  await withServer(async (baseUrl) => {
    // 1. Canonical Card & PDF hub returns 200 and highlights only Card & PDF Centre
    const cardPdfRes = await fetch(`${baseUrl}/services/card-pdf/`);
    assert.equal(cardPdfRes.status, 200);
    const cardPdfHtml = await cardPdfRes.text();
    assert.ok(cardPdfHtml.includes("Online Card &amp; PDF Centre"));
    assert.ok(
      cardPdfHtml.includes(
        'href="/services/card-pdf/" data-nav-match="cards-pdf" class="us-nav-link is-active"',
      ),
      "Card & PDF Centre nav item must have is-active class on /services/card-pdf/",
    );
    assert.equal(
      cardPdfHtml.includes('data-nav-match="services"\n                            class="us-nav-link is-active"'),
      false,
      "Digital Services button must not be active on /services/card-pdf/",
    );
    assert.equal(
      cardPdfHtml.includes('href="/cards-pdf/"'),
      false,
      "Templates must link to /services/card-pdf/, not deprecated /cards-pdf/",
    );

    // 2. Legacy /cards-pdf/ performs 301 redirect to /services/card-pdf/
    const legacyCardRes = await fetch(`${baseUrl}/cards-pdf/`, {
      redirect: "manual",
    });
    assert.equal(legacyCardRes.status, 301);
    assert.equal(
      legacyCardRes.headers.get("location"),
      "/services/card-pdf/",
    );

    // 3. Homepage security headers, skip link, Assamese tagline, WhatsApp button & verified JSON-LD
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    assert.equal(homeRes.headers.get("x-powered-by"), null);
    assert.equal(homeRes.headers.get("x-content-type-options"), "nosniff");
    assert.equal(
      homeRes.headers.get("referrer-policy"),
      "strict-origin-when-cross-origin",
    );
    assert.ok(homeRes.headers.get("content-security-policy")?.includes("object-src 'none'"));
    const homeHtml = await homeRes.text();
    assert.ok(homeHtml.includes("আপোনাৰ আমাৰ দোকান"));
    assert.ok(homeHtml.includes('class="us-skip-link"'));
    assert.ok(homeHtml.includes('class="us-whatsapp-float"'));
    assert.ok(homeHtml.includes('rel="canonical"'));
    assert.ok(homeHtml.includes('application/ld+json'));

    // 4. All hubs return 200 and every active product has valid pricing & stock
    for (const route of [
      "/services/",
      "/services/csc/",
      "/services/rto/",
      "/services/id-cards/",
      "/services/printing/",
      "/services/card-pdf/digital-document-printing/",
      "/services/banking-utility/",
      "/services/agriculture/",
      "/shop/",
      "/shop/?sort=price-asc",
      "/shop/?sort=price-desc",
      "/shop/?sort=name-asc",
      "/track/",
      "/contact/",
    ]) {
      const r = await fetch(`${baseUrl}${route}`);
      assert.equal(r.status, 200, `Expected 200 on ${route}`);
    }

    for (const p of productsList.filter((item) => item.is_active)) {
      assert.ok(Number.parseFloat(p.price) > 0);
      assert.ok(p.stock_quantity >= 0);
    }

    // 5. Search smart redirects & JSON API
    const panSearch = await fetch(`${baseUrl}/search/?q=PAN`, { redirect: "manual" });
    assert.equal(panSearch.status, 302);
    assert.equal(panSearch.headers.get("location"), "/services/?q=PAN");

    const apiSearch = await fetch(`${baseUrl}/api/search?q=printing`);
    assert.equal(apiSearch.status, 200);
    const apiJson = (await apiSearch.json()) as {
      destination: string;
      products: Array<{ name: string }>;
      services: Array<{ name: string }>;
    };
    assert.equal(apiJson.destination, "unified");
    assert.ok(apiJson.services.length >= 1);

    const apiProductSearch = await fetch(`${baseUrl}/api/search?q=a4`);
    assert.equal(apiProductSearch.status, 200);
    const apiProductJson = (await apiProductSearch.json()) as {
      products: Array<{ name: string }>;
    };
    assert.ok(apiProductJson.products.length >= 1);

    // 6. SEO robots.txt & sitemap.xml
    const robotsRes = await fetch(`${baseUrl}/robots.txt`);
    assert.equal(robotsRes.status, 200);
    const robotsTxt = await robotsRes.text();
    assert.ok(robotsTxt.includes("Disallow: /api/"));
    assert.ok(robotsTxt.includes("Sitemap:"));

    const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
    assert.equal(sitemapRes.status, 200);
    const sitemapXml = await sitemapRes.text();
    assert.ok(sitemapXml.includes("/services/card-pdf/</loc>"));
    assert.equal(sitemapXml.includes("/cards-pdf/</loc>"), false);

    // 7. Branded 404 & JSON API 404
    const notFoundHtmlRes = await fetch(`${baseUrl}/no-such-page-exists/`);
    assert.equal(notFoundHtmlRes.status, 404);
    const notFoundHtml = await notFoundHtmlRes.text();
    assert.ok(notFoundHtml.includes("Page not found"));

    const notFoundApiRes = await fetch(`${baseUrl}/api/unknown`);
    assert.equal(notFoundApiRes.status, 404);
  });
});
