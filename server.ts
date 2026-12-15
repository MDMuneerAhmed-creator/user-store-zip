import "dotenv/config";
import express, { NextFunction, Request, Response } from "express";
import { prisma, disconnectDatabase } from "./src/db/client.js";
import { serviceRepository } from "./src/repositories/serviceRepository.js";
import { productRepository } from "./src/repositories/productRepository.js";
import { settingRepository } from "./src/repositories/settingRepository.js";
import { getDataSourceMode } from "./src/config/dataSource.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CSC_SUB_CATEGORIES,
  buildCscWhatsappUrl,
  filterCscServices,
  getActiveCscServices,
  getCscServiceBySlug,
  getRelatedCscServices,
} from "./src/data/csc_services.js";
import {
  RTO_SUB_CATEGORIES,
  filterRtoServices,
  getActiveRtoServices,
  getRelatedRtoServices,
  getRtoServiceBySlug,
} from "./src/data/rto_services.js";
import {
  ID_CARDS_SUB_CATEGORIES,
  filterIdCardsServices,
  getActiveIdCardsServices,
  getIdCardsServiceBySlug,
  getRelatedIdCardsServices,
} from "./src/data/id_cards_services.js";
import {
  PRINTING_SUB_CATEGORIES,
  filterPrintingServices,
  getActivePrintingServices,
  getPrintingServiceBySlug,
  getRelatedPrintingServices,
} from "./src/data/printing_services.js";
import {
  CARD_PDF_SUB_CATEGORIES,
  filterCardPdfServices,
  getActiveCardPdfServices,
  getCardPdfServiceBySlug,
  getRelatedCardPdfServices,
} from "./src/data/card_pdf_services.js";
import {
  BANKING_UTILITY_SUB_CATEGORIES,
  buildBankingUtilityWhatsappMessage,
  filterBankingUtilityServices,
  getActiveBankingUtilityServices,
  getBankingUtilityServiceBySlug,
  getRelatedBankingUtilityServices,
} from "./src/data/banking_utility_services.js";
import {
  AGRICULTURE_SAFETY_NOTICE,
  AGRICULTURE_SUB_CATEGORIES,
  buildAgricultureWhatsappMessage,
  filterAgricultureServices,
  getActiveAgricultureServices,
  getAgricultureServiceBySlug,
  getRelatedAgricultureServices,
} from "./src/data/agriculture_services.js";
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
  getRelatedTrackingServices,
  getTrackingServiceBySlug,
} from "./src/data/tracking_services.js";
import { OFFICIAL_PORTALS_REGISTRY } from "./src/data/official_portals.js";
import {
  calculateProductScore,
  calculateServiceScore,
  normalizeSearchTerm,
  productMatchesQuery,
  runUnifiedSearch,
  serviceMatchesQuery,
} from "./src/data/search.js";
import {
  Product,
  Service,
  productCategoriesMap,
  productsList,
  promotionsList,
  serviceCategoriesMap,
  servicesList,
  siteConfig,
  trackingCatalogServiceIds,
} from "./src/data/store.js";
import {
  CONTACT_PAGE_FAQS,
  CONTACT_PRIVACY_NOTICE,
  CONTACT_QUICK_LINKS,
  MAX_ENQUIRY_MESSAGE_LENGTH,
  VERIFIED_CONTACT_INFO,
  buildContactEnquiryCatalog,
  validateAndBuildContactWhatsapp,
} from "./src/data/contact.js";
import { CustomerRegistrationService, RegistrationValidationError, RegistrationUnavailableError, RegistrationRateLimitedError, REGISTRATION_CONFIRMATION_COOKIE, REGISTRATION_CONFIRMATION_TTL_MS, validateRegistrationInput } from "./src/auth/customerRegistration.js";
import { LoginRateLimiter } from "./src/auth/loginRateLimiter.js";
import { createPreAuthCsrfToken, readCookie, verifyPreAuthCsrf } from "./src/auth/preAuthCsrf.js";
import { EmailVerificationDelivery, TestEmailDelivery, UnconfiguredEmailDelivery } from "./src/auth/emailDelivery.js";
import { SecurityLogEntry } from "./src/auth/securityLogger.js";
import { createOpaqueToken } from "./src/auth/tokens.js";
import { AuthenticationService } from "./src/auth/authenticationService.js";
import { PasswordResetService } from "./src/auth/passwordResetService.js";
import { SessionService } from "./src/auth/sessionService.js";
import { loadSession } from "./src/auth/sessionMiddleware.js";
import { createCustomerAuthenticationRouter } from "./src/auth/customerAuthenticationRoutes.js";
import { createGoogleAuthenticationRouter } from "./src/auth/googleAuthenticationRoutes.js";
import { createAdminAuthenticationRouter } from "./src/auth/adminAuthenticationRoutes.js";
import { GoogleAuthenticationService } from "./src/auth/googleAuthenticationService.js";
import { createGoogleOidcAdapter, isGoogleOAuthConfigured } from "./src/auth/googleOidc.js";
import { enforceRouteAccess } from "./src/auth/routeAccessPolicy.js";
import { createCustomerAccountSecurityRouter } from "./src/auth/customerAccountSecurityRoutes.js";
import { createAdminSessionRouter } from "./src/auth/adminSessionRoutes.js";
import { startAuthenticationMaintenanceScheduler } from "./src/auth/authMaintenance.js";
import { createApplicationPreviewRouter } from "./src/preview/applicationPreviewRoutes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";
const authenticationSessions = new SessionService(prisma as never);

const viewsDir = path.join(
  __dirname.endsWith(`${path.sep}dist`) ? path.dirname(__dirname) : __dirname,
  "views",
);
const publicDir = path.join(
  __dirname.endsWith(`${path.sep}dist`) ? path.dirname(__dirname) : __dirname,
  "public",
);

app.disable("x-powered-by");
const trustedProxyCidrs = (process.env.TRUSTED_PROXY_CIDRS || "").split(",").map((entry) => entry.trim()).filter(Boolean);
app.set("trust proxy", trustedProxyCidrs.length ? trustedProxyCidrs : false);
app.set("view engine", "ejs");
app.set("views", viewsDir);

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: https:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()",
  );
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  res.setHeader("Content-Security-Policy", CONTENT_SECURITY_POLICY);
  if (process.env.NODE_ENV === "production" && req.secure) res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");

  const configuredBase = (process.env.APP_URL || "").trim().replace(/\/+$/, "");
  const hostHeader = req.get("host");
  const requestOrigin = hostHeader ? `${req.protocol}://${hostHeader}` : "";
  const baseUrl = configuredBase || requestOrigin;
  const cleanPath = req.path || "/";
  res.locals.canonicalUrl =
    baseUrl && !cleanPath.startsWith("/api/") ? `${baseUrl}${cleanPath}` : "";
  res.locals.ogImageUrl = baseUrl
    ? `${baseUrl}/static/core/images/hero-user-store-seamless.webp?v=4`
    : "/static/core/images/hero-user-store-seamless.webp?v=4";

  const schemaGraph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Store",
        name: VERIFIED_CONTACT_INFO.businessName,
        alternateName: VERIFIED_CONTACT_INFO.tagline,
        description:
          "Local destination for CSC government services, driving licence assistance, printing, electronics and everyday shopping.",
        ...(baseUrl ? { url: `${baseUrl}/` } : {}),
        telephone: VERIFIED_CONTACT_INFO.phoneDisplay,
        email: VERIFIED_CONTACT_INFO.email,
        sameAs: VERIFIED_CONTACT_INFO.socialLinks.map((s) => s.url),
      },
      {
        "@type": "WebSite",
        name: VERIFIED_CONTACT_INFO.businessName,
        ...(baseUrl ? { url: `${baseUrl}/` } : {}),
      },
    ],
  };
  res.locals.structuredDataJson = JSON.stringify(schemaGraph).replace(/</g, "\\u003c");
  next();
});

app.use(
  express.static(publicDir, {
    maxAge: "7d",
    etag: true,
    lastModified: true,
  }),
);

if (getDataSourceMode() === "postgres") {
  app.use(loadSession(authenticationSessions), enforceRouteAccess, (req: Request, res: Response, next: NextFunction) => {
    res.locals.authUser = req.auth;
    res.locals.authRoutesAvailable = true;
    if (req.auth) res.setHeader("Cache-Control", "no-store, private");
    const sessionCsrfName = process.env.NODE_ENV === "production" || req.secure ? "__Host-UserStoreSessionCsrf" : "UserStoreSessionCsrf";
    res.locals.sessionCsrfToken = req.auth ? readCookie(req.get("cookie"), sessionCsrfName) ?? "" : "";
    next();
  });
  app.use(createCustomerAuthenticationRouter({
    sessionService: authenticationSessions,
    getAuthenticationService,
    getPasswordResetService,
    getRegistrationService: () => {
      try { return getRegistrationService(); } catch { return undefined; }
    },
  }));
  app.use(createCustomerAccountSecurityRouter({ sessions: authenticationSessions }));
  app.use(createGoogleAuthenticationRouter({
    sessionService: authenticationSessions,
    getGoogleAuthenticationService: () => {
      const oidc = createGoogleOidcAdapter();
      return oidc && isGoogleOAuthConfigured()
        ? new GoogleAuthenticationService({ db: prisma as never, oidc, sessions: authenticationSessions })
        : undefined;
    },
  }));
  app.use(createAdminAuthenticationRouter({ sessions: authenticationSessions }));
  app.use(createAdminSessionRouter(authenticationSessions));
} else if (
  getDataSourceMode() === "static" &&
  ["development", "test"].includes(process.env.NODE_ENV || "") &&
  process.env.USER_STORE_ENABLE_PREVIEW === "1"
) {
  app.use(createApplicationPreviewRouter());
}

app.locals.site = siteConfig;
app.locals.contact = VERIFIED_CONTACT_INFO;

app.locals.truncateWords = (text: string, limit: number): string => {
  if (!text) return "";
  const words = text.trim().split(/\s+/);
  if (words.length <= limit) return text;
  return `${words.slice(0, limit).join(" ")}...`;
};

app.locals.whatsappInquiryUrl = (message: string): string => {
  return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(message)}`;
};

app.locals.cscWhatsappUrl = (serviceName: string): string => {
  return buildCscWhatsappUrl(siteConfig.whatsappNumber, serviceName);
};

app.locals.hubWhatsappUrl = (basePath: string, serviceName: string): string => {
  if (basePath === "/track/") {
    const msg = buildTrackingWhatsappMessage(serviceName);
    return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(msg)}`;
  }
  if (basePath === "/services/agriculture/") {
    const msg = buildAgricultureWhatsappMessage(serviceName);
    return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(msg)}`;
  }
  if (basePath === "/services/banking-utility/") {
    const msg = buildBankingUtilityWhatsappMessage(serviceName);
    return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(msg)}`;
  }
  return buildCscWhatsappUrl(siteConfig.whatsappNumber, serviceName);
};

const VERIFIED_PORTAL_ORIGINS = new Set<string>(
  OFFICIAL_PORTALS_REGISTRY.filter(
    (p) =>
      p.verificationStatus === "VERIFIED_WORKING" ||
      p.verificationStatus === "VERIFIED_RESTRICTED",
  ).map((p) => new URL(p.url).origin),
);

app.locals.isPortalActionAvailable = (portalUrl?: string): boolean => {
  if (!portalUrl) return false;
  const trimmed = portalUrl.trim();
  if (trimmed.startsWith("/")) return true;
  if (trimmed.startsWith("https://wa.me/")) return true;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    const exact = OFFICIAL_PORTALS_REGISTRY.find((p) => p.url === trimmed);
    if (exact) {
      return (
        exact.verificationStatus === "VERIFIED_WORKING" ||
        exact.verificationStatus === "VERIFIED_RESTRICTED"
      );
    }
    return VERIFIED_PORTAL_ORIGINS.has(parsed.origin);
  } catch {
    return false;
  }
};

app.locals.formatServicePrice = (service: Service): string => {
  if (service.indicative_fee && service.indicative_fee.trim()) {
    return `₹${service.indicative_fee}`;
  }
  return service.pricingText || "Contact User Store for pricing.";
};

app.locals.productWhatsappUrl = (
  product: { name: string; price: string; sku?: string },
  quantity = 1,
): string => {
  const safeQty = Number.isFinite(quantity) && quantity >= 1 ? Math.floor(quantity) : 1;
  const lines = [
    "Hello User Store,",
    "",
    "I would like to enquire about the following product:",
    "",
    `Product: ${product.name}`,
    `Price: ₹${product.price}`,
    `Quantity: ${safeQty}`,
  ];
  if (product.sku && product.sku.trim()) {
    lines.push(`Product ID: ${product.sku.trim()}`);
  }
  lines.push("", "Please confirm availability and ordering details.");
  return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
};

export type ProductSortOption =
  | "default"
  | "price-asc"
  | "price-desc"
  | "name-asc"
  | "name-desc";

const VALID_PRODUCT_SORTS = new Set<ProductSortOption>([
  "default",
  "price-asc",
  "price-desc",
  "name-asc",
  "name-desc",
]);

app.locals.shopQueryHref = (
  categorySlug = "",
  searchQuery = "",
  sortBy = "default",
): string => {
  const params = new URLSearchParams();
  if (categorySlug) params.set("category", categorySlug);
  if (searchQuery) params.set("q", searchQuery);
  if (sortBy && sortBy !== "default") params.set("sort", sortBy);
  const qs = params.toString();
  return qs ? `/shop/?${qs}` : "/shop/";
};

// Unified JSON search API for header & internal page autocomplete (supports scope=all|products|services|csc)
app.get("/api/search", async (req: Request, res: Response) => {
  const rawQuery = typeof req.query.q === "string" ? req.query.q : "";
  const scope = typeof req.query.scope === "string" ? req.query.scope.trim().toLowerCase() : "all";
  const [products, services] = getDataSourceMode() === "postgres"
    ? await Promise.all([productRepository.getProducts(), serviceRepository.getServices()])
    : [productsList, servicesList];
  const result = runUnifiedSearch(rawQuery, products, services);

  let topProducts: Product[] = [];
  let topServices: Service[] = [];

  if (scope === "products") {
    topProducts = result.products
      .map((p) => ({ item: p, score: calculateProductScore(p, result.query) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.item);
  } else if (scope === "services") {
    topServices = result.services
      .map((s) => ({ item: s, score: calculateServiceScore(s, result.query) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.item);
  } else if (scope === "csc") {
    topServices = result.services
      .filter((s) => s.category.code === "csc")
      .map((s) => ({ item: s, score: calculateServiceScore(s, result.query) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.item);
  } else if (scope === "rto") {
    topServices = result.services
      .filter((s) => s.category.code === "rto")
      .map((s) => ({ item: s, score: calculateServiceScore(s, result.query) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.item);
  } else if (scope === "id_cards") {
    topServices = result.services
      .filter((s) => s.category.code === "id_cards")
      .map((s) => ({ item: s, score: calculateServiceScore(s, result.query) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.item);
  } else if (scope === "printing" || scope === "xerox") {
    topServices = result.services
      .filter((s) => s.category.code === "xerox" || s.category.code === "printing")
      .map((s) => ({ item: s, score: calculateServiceScore(s, result.query) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.item);
  } else if (scope === "card-pdf" || scope === "cards") {
    topServices = result.services
      .filter((s) => s.category.code === "cards")
      .map((s) => ({ item: s, score: calculateServiceScore(s, result.query) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.item);
  } else if (scope === "banking-utility" || scope === "banking") {
    topServices = result.services
      .filter((s) => s.category.code === "banking")
      .map((s) => ({ item: s, score: calculateServiceScore(s, result.query) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.item);
  } else if (scope === "agriculture" || scope === "farmer") {
    topServices = result.services
      .filter((s) => s.category.code === "agriculture")
      .map((s) => ({ item: s, score: calculateServiceScore(s, result.query) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.item);
  } else if (scope === "tracking") {
    topServices = result.services
      .filter((s) => trackingCatalogServiceIds.has(s.id))
      .map((s) => ({ item: s, score: calculateServiceScore(s, result.query) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.item);
  } else {
    const allScored = [
      ...result.products.map((p) => ({
        type: "product" as const,
        item: p,
        score: calculateProductScore(p, result.query),
      })),
      ...result.services.map((s) => ({
        type: "service" as const,
        item: s,
        score: calculateServiceScore(s, result.query),
      })),
    ]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    topProducts = allScored
      .filter((x) => x.type === "product")
      .map((x) => x.item as Product);
    topServices = allScored
      .filter((x) => x.type === "service")
      .map((x) => x.item as Service);
  }

  res.json({
    query: result.query,
    destination: result.destination,
    products: topProducts.map((p) => ({
      id: p.id,
      name: p.name,
      price: p.price,
      sku: p.sku,
      categoryName: p.category.name,
      image_url: p.image_url || "/static/core/images/product-placeholder.svg",
      href: `/shop/?q=${encodeURIComponent(p.name)}`,
    })),
    services: topServices.map((s) => ({
      id: s.id,
      name: s.name,
      categoryName: s.category.name,
      categoryCode: s.category.code,
      indicative_fee: s.indicative_fee,
      pricingText: s.pricingText || "",
      href:
        s.detailHref ||
        `/services/?category=${encodeURIComponent(s.category.code)}&q=${encodeURIComponent(s.name)}`,
    })),
  });
});

// Unified global search route (smart routing based on actual catalogue matches)
app.get("/search/", async (req: Request, res: Response) => {
  const rawQuery = typeof req.query.q === "string" ? req.query.q : "";
  const [products, services] = getDataSourceMode() === "postgres"
    ? await Promise.all([productRepository.getProducts(), serviceRepository.getServices()])
    : [productsList, servicesList];
  const result = runUnifiedSearch(rawQuery, products, services);

  if (result.destination === "store") {
    res.redirect(302, `/shop/?q=${encodeURIComponent(result.query)}`);
    return;
  }

  if (result.destination === "services") {
    res.redirect(302, `/services/?q=${encodeURIComponent(result.query)}`);
    return;
  }

  res.render("core/search_results", {
    currentPath: "/search/",
    query: result.query,
    products: result.products,
    services: result.services,
    destination: result.destination,
  });
});

// Core homepage
app.get("/", async (_req: Request, res: Response) => {
  const [allCategories, allProducts, promotions] = getDataSourceMode() === "postgres"
    ? await Promise.all([serviceRepository.getCategories(), productRepository.getProducts(), serviceRepository.getPromotions()])
    : [Array.from(serviceCategoriesMap.values()).filter((c) => c.is_active), productsList.filter((p) => p.is_active), promotionsList.filter((p) => p.is_active)];
  const categories = allCategories.slice(0, 6);
  const products = allProducts.slice(0, 8);
  res.render("core/home", {
    currentPath: "/",
    categories,
    products,
    promotions,
  });
});

// Dedicated CSC Government Services landing page
app.get("/services/csc/", (req: Request, res: Response) => {
  const activeSubCategory =
    typeof req.query.type === "string"
      ? req.query.type.trim().toLowerCase()
      : "";
  const searchQuery =
    typeof req.query.q === "string" ? normalizeSearchTerm(req.query.q) : "";

  const allCscServices = getActiveCscServices();
  const cscServices = filterCscServices(activeSubCategory, searchQuery);
  const selectedSubCategory =
    CSC_SUB_CATEGORIES.find(
      (cat) => cat.code.toLowerCase() === activeSubCategory,
    ) ?? CSC_SUB_CATEGORIES[0];

  res.render("services/csc_landing", {
    currentPath: "/services/csc/",
    cscServices,
    totalCscCount: allCscServices.length,
    subCategories: CSC_SUB_CATEGORIES,
    activeSubCategory,
    selectedSubCategory,
    searchQuery,
  });
});

// Reusable dynamic CSC service detail page
app.get("/services/csc/:slug/", (req: Request, res: Response) => {
  const rawSlug = typeof req.params.slug === "string" ? req.params.slug : "";
  const service = getCscServiceBySlug(rawSlug);
  if (!service) {
    res.status(404).render("errors/404", {
      currentPath: req.path,
    });
    return;
  }

  const relatedServices = getRelatedCscServices(service, 3);
  res.render("services/csc_detail", {
    currentPath: "/services/csc/",
    service,
    relatedServices,
  });
});

const RTO_LANDING_HUB = {
  pageTitle: "Driving Licence & RTO Services | User Store",
  currentPath: "/services/rto/",
  basePath: "/services/rto/",
  hubTitle: "Driving Licence & RTO",
  eyebrow: "Parivahan, Sarathi & Vahan Assistance",
  heading: "Driving Licence & RTO Services",
  subtitle:
    "Guided document checklist preparation, Sarathi & Vahan online filing, appointment slot booking, and Assam DTO guidance for Learner's Licence, Driving Licence, RC, and E-Challan services.",
  filterAriaLabel: "RTO service categories",
  searchFormId: "usRtoSearchForm",
  searchTypeId: "usRtoSearchType",
  searchInputId: "usRtoSearchInput",
  searchLabel: "Search Driving Licence and RTO services",
  searchPlaceholder:
    "Search LL, DL renewal, Duplicate RC, NOC, E-Challan...",
  emptyHeading: "No matching RTO services found",
  emptyText:
    "Try clearing your search filter or message User Store directly on WhatsApp to ask about another Sarathi or Vahan service.",
  allLabel: "View All RTO Services",
  whatsappFallbackTopic: "Driving Licence & RTO Services",
  disclaimerText:
    "User Store provides guided document checklist verification, scanning, and Parivahan / Sarathi / Vahan online portal assistance. Eligibility rules, statutory CMVR Rule 32 & Rule 81 government fees, driving skill tests, and final approvals are governed strictly by the Ministry of Road Transport & Highways and your Assam DTO/RTO authority. Never share banking passwords, PINs, or OTPs over chat.",
};

const RTO_DETAIL_HUB = {
  basePath: "/services/rto/",
  hubTitle: "Driving Licence & RTO",
  docHelperCopy:
    "Use this checklist to prepare your original documents before visiting User Store or your Assam DTO/RTO appointment. No files or personal data are uploaded on this page.",
  relatedEyebrow: "More RTO Services",
  relatedHeading: "Related Driving Licence & RTO Assistance",
  allLabel: "All RTO Services",
};

// Dedicated Driving Licence & RTO Services landing page (reuses CSC landing template)
app.get("/services/rto/", (req: Request, res: Response) => {
  const activeSubCategory =
    typeof req.query.type === "string"
      ? req.query.type.trim().toLowerCase()
      : "";
  const searchQuery =
    typeof req.query.q === "string" ? normalizeSearchTerm(req.query.q) : "";

  const allRtoServices = getActiveRtoServices();
  const rtoServices = filterRtoServices(activeSubCategory, searchQuery);
  const selectedSubCategory =
    RTO_SUB_CATEGORIES.find(
      (cat) => cat.code.toLowerCase() === activeSubCategory,
    ) ?? RTO_SUB_CATEGORIES[0];

  res.render("services/csc_landing", {
    currentPath: "/services/rto/",
    cscServices: rtoServices,
    totalCscCount: allRtoServices.length,
    subCategories: RTO_SUB_CATEGORIES,
    activeSubCategory,
    selectedSubCategory,
    searchQuery,
    hub: RTO_LANDING_HUB,
  });
});

// Reusable dynamic RTO service detail page (reuses CSC detail template)
app.get("/services/rto/:slug/", (req: Request, res: Response) => {
  const rawSlug = typeof req.params.slug === "string" ? req.params.slug : "";
  const service = getRtoServiceBySlug(rawSlug);
  if (!service) {
    res.status(404).render("errors/404", {
      currentPath: req.path,
    });
    return;
  }

  const relatedServices = getRelatedRtoServices(service, 3);
  res.render("services/csc_detail", {
    currentPath: "/services/rto/",
    service,
    relatedServices,
    hub: RTO_DETAIL_HUB,
  });
});

const ID_CARDS_LANDING_HUB = {
  pageTitle: "PAN, Voter & ID Cards Services | User Store",
  currentPath: "/services/id-cards/",
  basePath: "/services/id-cards/",
  hubTitle: "PAN, Voter & ID Cards",
  eyebrow: "Protean, Voter ECI & UIDAI Assistance",
  heading: "PAN, Voter & ID Cards Services",
  subtitle:
    "Guided document preparation, Form 49A/CSF, Form 6/8 voter registration, e-EPIC download, and UIDAI e-Aadhaar & PVC card ordering assistance at User Store.",
  filterAriaLabel: "ID card service categories",
  searchFormId: "usIdCardsSearchForm",
  searchTypeId: "usIdCardsSearchType",
  searchInputId: "usIdCardsSearchInput",
  searchLabel: "Search PAN, Voter & ID Card services",
  searchPlaceholder:
    "Search PAN card, Voter ID, e-EPIC, Aadhaar download, PVC card...",
  emptyHeading: "No matching ID services found",
  emptyText:
    "Try clearing your search filter or message User Store directly on WhatsApp to ask about another identity document service.",
  allLabel: "View All ID Services",
  whatsappFallbackTopic: "PAN, Voter & ID Cards Services",
  disclaimerText:
    "User Store provides guided document checklist verification, scanning, and online portal assistance (Protean/UTIITSL, Voter ECI, UIDAI). Statutory government fees (such as ₹107 for PAN or ₹50 for Aadhaar PVC) and final approvals are governed strictly by Income Tax Department, Election Commission of India, and UIDAI. User Store is not an authorized Aadhaar enrolment centre. Never share banking passwords, PINs, or OTPs over chat.",
};

const ID_CARDS_DETAIL_HUB = {
  basePath: "/services/id-cards/",
  hubTitle: "PAN, Voter & ID Cards",
  docHelperCopy:
    "Use this checklist to prepare your original documents before visiting User Store. No files or personal data are uploaded on this page.",
  relatedEyebrow: "More ID Services",
  relatedHeading: "Related PAN, Voter & ID Card Assistance",
  allLabel: "All ID Services",
};

// Dedicated PAN, Voter & ID Cards Services landing page (reuses CSC landing template)
app.get("/services/id-cards/", (req: Request, res: Response) => {
  const activeSubCategory =
    typeof req.query.type === "string"
      ? req.query.type.trim().toLowerCase()
      : "";
  const searchQuery =
    typeof req.query.q === "string" ? normalizeSearchTerm(req.query.q) : "";

  const allIdCardsServices = getActiveIdCardsServices();
  const idCardsServices = filterIdCardsServices(activeSubCategory, searchQuery);
  const selectedSubCategory =
    ID_CARDS_SUB_CATEGORIES.find(
      (cat) => cat.code.toLowerCase() === activeSubCategory,
    ) ?? ID_CARDS_SUB_CATEGORIES[0];

  res.render("services/csc_landing", {
    currentPath: "/services/id-cards/",
    cscServices: idCardsServices,
    totalCscCount: allIdCardsServices.length,
    subCategories: ID_CARDS_SUB_CATEGORIES,
    activeSubCategory,
    selectedSubCategory,
    searchQuery,
    hub: ID_CARDS_LANDING_HUB,
  });
});

// Reusable dynamic ID Cards service detail page (reuses CSC detail template)
app.get("/services/id-cards/:slug/", (req: Request, res: Response) => {
  const rawSlug = typeof req.params.slug === "string" ? req.params.slug : "";
  const service = getIdCardsServiceBySlug(rawSlug);
  if (!service) {
    res.status(404).render("errors/404", {
      currentPath: req.path,
    });
    return;
  }

  const relatedServices = getRelatedIdCardsServices(service, 3);
  res.render("services/csc_detail", {
    currentPath: "/services/id-cards/",
    service,
    relatedServices,
    hub: ID_CARDS_DETAIL_HUB,
  });
});

const PRINTING_LANDING_HUB = {
  pageTitle: "Xerox & Printing Services | User Store",
  currentPath: "/services/printing/",
  basePath: "/services/printing/",
  hubTitle: "Xerox & Printing Services",
  eyebrow: "High-Speed Print, Copy, Scan & Lamination",
  heading: "Xerox & Printing Services",
  subtitle:
    "Professional black-and-white & colour printing, document photocopying, high-resolution scanning, thermal lamination, spiral binding, and resume formatting at User Store.",
  filterAriaLabel: "Printing service categories",
  searchFormId: "usPrintingSearchForm",
  searchTypeId: "usPrintingSearchType",
  searchInputId: "usPrintingSearchInput",
  searchLabel: "Search Xerox & Printing services",
  searchPlaceholder:
    "Search color printing, photocopy, scanning, lamination, binding...",
  emptyHeading: "No matching printing services found",
  emptyText:
    "Try clearing your search filter or message User Store directly on WhatsApp for custom printing requirements.",
  allLabel: "View All Printing Services",
  whatsappFallbackTopic: "Xerox & Printing Services",
  disclaimerText:
    "User Store provides high-speed printing, photocopying, document scanning, thermal lamination, and binding services. Files can be shared via USB, WhatsApp, or email. Never share sensitive banking passwords, PINs, or OTPs over chat.",
};

const PRINTING_DETAIL_HUB = {
  basePath: "/services/printing/",
  hubTitle: "Xerox & Printing",
  docHelperCopy:
    "Use this preparation guide before bringing your files to User Store or sharing them via WhatsApp/email. No files or personal data are uploaded on this website.",
  relatedEyebrow: "More Printing Services",
  relatedHeading: "Related Xerox & Printing Assistance",
  allLabel: "All Printing Services",
};

// Dedicated Xerox & Printing Services landing page
app.get("/services/printing/", (req: Request, res: Response) => {
  const activeSubCategory =
    typeof req.query.type === "string"
      ? req.query.type.trim().toLowerCase()
      : "";
  const searchQuery =
    typeof req.query.q === "string" ? normalizeSearchTerm(req.query.q) : "";

  const allPrintingServices = getActivePrintingServices();
  const printingServices = filterPrintingServices(activeSubCategory, searchQuery);
  const selectedSubCategory =
    PRINTING_SUB_CATEGORIES.find(
      (cat) => cat.code.toLowerCase() === activeSubCategory,
    ) ?? PRINTING_SUB_CATEGORIES[0];

  res.render("services/csc_landing", {
    currentPath: "/services/printing/",
    cscServices: printingServices,
    totalCscCount: allPrintingServices.length,
    subCategories: PRINTING_SUB_CATEGORIES,
    activeSubCategory,
    selectedSubCategory,
    searchQuery,
    hub: PRINTING_LANDING_HUB,
  });
});

// Reusable dynamic Xerox & Printing service detail page
app.get("/services/printing/:slug/", (req: Request, res: Response) => {
  const rawSlug = typeof req.params.slug === "string" ? req.params.slug : "";
  const service = getPrintingServiceBySlug(rawSlug);
  if (!service) {
    res.status(404).render("errors/404", {
      currentPath: req.path,
    });
    return;
  }

  const relatedServices = getRelatedPrintingServices(service, 3);
  res.render("services/csc_detail", {
    currentPath: "/services/printing/",
    service,
    relatedServices,
    hub: PRINTING_DETAIL_HUB,
  });
});

const CARD_PDF_LANDING_HUB = {
  pageTitle: "Online Card & PDF Centre | User Store",
  currentPath: "/services/card-pdf/",
  basePath: "/services/card-pdf/",
  hubTitle: "Online Card & PDF Centre",
  eyebrow: "Digital Document, Card & Certificate Downloads",
  heading: "Online Card & PDF Centre",
  subtitle:
    "Get assistance with downloading government cards, digital certificates, PDF documents and printing services, all in one place.",
  filterAriaLabel: "Card and PDF service categories",
  searchFormId: "usCardPdfSearchForm",
  searchTypeId: "usCardPdfSearchType",
  searchInputId: "usCardPdfSearchInput",
  searchLabel: "Search card and PDF services",
  searchPlaceholder:
    "Search PAN download, Aadhaar, Ayushman, PDF merge, compression...",
  emptyHeading: "No matching card & PDF services found",
  emptyText:
    "Try clearing your search filter or message User Store directly on WhatsApp for document assistance.",
  allLabel: "View All Card & PDF Services",
  whatsappFallbackTopic: "Online Card & PDF Centre",
  disclaimerText:
    "User Store provides assisted digital document retrieval, certificate downloads, PDF conversion, merging, and compression assistance. Official document verification requires authentication directly on government portals (UIDAI, ECI, Income Tax, Sewa Setu). Never share sensitive passwords, PINs, or OTPs over chat.",
};

const CARD_PDF_DETAIL_HUB = {
  basePath: "/services/card-pdf/",
  hubTitle: "Online Card & PDF Centre",
  docHelperCopy:
    "Use this preparation guide before visiting User Store. No personal documents or sensitive credentials are uploaded on this website.",
  relatedEyebrow: "More Card & PDF Services",
  relatedHeading: "Related Card & PDF Assistance",
  allLabel: "All Card & PDF Services",
};

// Dedicated Online Card & PDF Centre landing page
app.get("/services/card-pdf/", (req: Request, res: Response) => {
  const activeSubCategory =
    typeof req.query.type === "string"
      ? req.query.type.trim().toLowerCase()
      : "";
  const searchQuery =
    typeof req.query.q === "string" ? normalizeSearchTerm(req.query.q) : "";

  const allCardPdfServices = getActiveCardPdfServices();
  const cardPdfServices = filterCardPdfServices(activeSubCategory, searchQuery);
  const selectedSubCategory =
    CARD_PDF_SUB_CATEGORIES.find(
      (cat) => cat.code.toLowerCase() === activeSubCategory,
    ) ?? CARD_PDF_SUB_CATEGORIES[0];

  res.render("services/csc_landing", {
    currentPath: "/services/card-pdf/",
    cscServices: cardPdfServices,
    totalCscCount: allCardPdfServices.length,
    subCategories: CARD_PDF_SUB_CATEGORIES,
    activeSubCategory,
    selectedSubCategory,
    searchQuery,
    hub: CARD_PDF_LANDING_HUB,
  });
});

// Reusable dynamic Online Card & PDF Centre service detail page
app.get("/services/card-pdf/:slug/", (req: Request, res: Response) => {
  const rawSlug = typeof req.params.slug === "string" ? req.params.slug : "";
  const service = getCardPdfServiceBySlug(rawSlug);
  if (!service) {
    res.status(404).render("errors/404", {
      currentPath: req.path,
    });
    return;
  }

  const relatedServices = getRelatedCardPdfServices(service, 3);
  res.render("services/csc_detail", {
    currentPath: "/services/card-pdf/",
    service,
    relatedServices,
    hub: CARD_PDF_DETAIL_HUB,
  });
});

// Redirect old cards-pdf route to new standardized route
app.get("/cards-pdf/", (_req: Request, res: Response) => {
  res.redirect(301, "/services/card-pdf/");
});

const BANKING_UTILITY_LANDING_HUB = {
  pageTitle: "Banking & Utility Help | User Store",
  currentPath: "/services/banking-utility/",
  basePath: "/services/banking-utility/",
  hubTitle: "Banking & Utility Help",
  eyebrow: "Everyday Banking, Utility & Social Security Services",
  heading: "Banking & Utility Help",
  subtitle:
    "Get assistance with everyday banking services, utility bills, mobile recharges, pension schemes and essential financial services at User Store.",
  filterAriaLabel: "Banking and utility service categories",
  searchFormId: "usBankingUtilitySearchForm",
  searchTypeId: "usBankingUtilitySearchType",
  searchInputId: "usBankingUtilitySearchInput",
  searchLabel: "Search Banking & Utility services",
  searchPlaceholder:
    "Search APDCL electricity bill, mobile recharge, LPG booking, Jeevan Pramaan, Jan Dhan...",
  emptyHeading: "No matching banking or utility services found",
  emptyText:
    "Try clearing your search filter or message User Store directly on WhatsApp for guided assistance.",
  allLabel: "View All Banking & Utility Services",
  whatsappFallbackTopic: "Banking & Utility Help",
  disclaimerText:
    "User Store provides informational assistance, application form support, and digital document retrieval. Bank accounts are opened and approved solely by authorized banking institutions. Electricity supply, LPG delivery, and pension disbursements are determined exclusively by official authorities. User Store does not conduct cash withdrawals, deposits, or fund transfers.",
  safetyNotice:
    "Never share your banking password, OTP, UPI PIN or card security details. Complete sensitive authentication directly through the official service provider.",
};

const BANKING_UTILITY_DETAIL_HUB = {
  basePath: "/services/banking-utility/",
  hubTitle: "Banking & Utility Help",
  docHelperCopy:
    "Use this preparation guide before visiting User Store. No banking passwords, PINs, or sensitive personal credentials are collected on this website.",
  relatedEyebrow: "More Banking & Utility Services",
  relatedHeading: "Related Banking & Utility Assistance",
  allLabel: "All Banking & Utility Services",
  safetyNotice:
    "Never share your banking password, OTP, UPI PIN or card security details. Complete sensitive authentication directly through the official service provider.",
};

// Dedicated Banking & Utility Help landing page
app.get("/services/banking-utility/", (req: Request, res: Response) => {
  const activeSubCategory =
    typeof req.query.type === "string"
      ? req.query.type.trim().toLowerCase()
      : "";
  const searchQuery =
    typeof req.query.q === "string" ? normalizeSearchTerm(req.query.q) : "";

  const allBankingServices = getActiveBankingUtilityServices();
  const bankingServices = filterBankingUtilityServices(activeSubCategory, searchQuery);
  const selectedSubCategory =
    BANKING_UTILITY_SUB_CATEGORIES.find(
      (cat) => cat.code.toLowerCase() === activeSubCategory,
    ) ?? BANKING_UTILITY_SUB_CATEGORIES[0];

  res.render("services/csc_landing", {
    currentPath: "/services/banking-utility/",
    cscServices: bankingServices,
    totalCscCount: allBankingServices.length,
    subCategories: BANKING_UTILITY_SUB_CATEGORIES,
    activeSubCategory,
    selectedSubCategory,
    searchQuery,
    hub: BANKING_UTILITY_LANDING_HUB,
  });
});

// Reusable dynamic Banking & Utility service detail page
app.get("/services/banking-utility/:slug/", (req: Request, res: Response) => {
  const rawSlug = typeof req.params.slug === "string" ? req.params.slug : "";
  const service = getBankingUtilityServiceBySlug(rawSlug);
  if (!service) {
    res.status(404).render("errors/404", {
      currentPath: req.path,
    });
    return;
  }

  const relatedServices = getRelatedBankingUtilityServices(service, 3);
  res.render("services/csc_detail", {
    currentPath: "/services/banking-utility/",
    service,
    relatedServices,
    hub: BANKING_UTILITY_DETAIL_HUB,
  });
});

const AGRICULTURE_LANDING_HUB = {
  pageTitle: "Agriculture & Farmer Support | User Store",
  currentPath: "/services/agriculture/",
  basePath: "/services/agriculture/",
  hubTitle: "Agriculture & Farmer Support",
  eyebrow: "Farmer Welfare, Land Records & Scheme Support",
  heading: "Agriculture & Farmer Support",
  subtitle:
    "Get assistance with farmer registration, agricultural schemes, crop insurance, land records and government benefits for farmers across Assam.",
  filterAriaLabel: "Agriculture and farmer support categories",
  searchFormId: "usAgricultureSearchForm",
  searchTypeId: "usAgricultureSearchType",
  searchInputId: "usAgricultureSearchInput",
  searchLabel: "Search Agriculture & Farmer Support services",
  searchPlaceholder:
    "Search PM-KISAN, e-KYC, PMFBY crop insurance, Jamabandi, Dharitree, KCC, Soil Health Card...",
  emptyHeading: "No matching agriculture or farmer support services found",
  emptyText:
    "Try clearing your search filter or message User Store directly on WhatsApp for guided assistance.",
  allLabel: "View All Farmer Support Services",
  whatsappFallbackTopic: "Agriculture & Farmer Support",
  disclaimerText:
    "User Store provides informational guidance, document preparation, and official portal navigation for farmers. Scheme eligibility, land record mutations, crop insurance claims, agricultural subsidies, and loan sanctions are decided solely by authorized government authorities and lending banks.",
  safetyNotice: AGRICULTURE_SAFETY_NOTICE,
};

const AGRICULTURE_DETAIL_HUB = {
  basePath: "/services/agriculture/",
  hubTitle: "Agriculture & Farmer Support",
  docHelperCopy:
    "Use this checklist to prepare your documents before visiting User Store. No Aadhaar numbers, Dag/Patta details, bank accounts, or OTPs are collected on this website.",
  relatedEyebrow: "More Farmer Support Services",
  relatedHeading: "Related Agriculture & Land Record Assistance",
  allLabel: "All Farmer Support Services",
  safetyNotice: AGRICULTURE_SAFETY_NOTICE,
};

// Dedicated Agriculture & Farmer Support landing page
app.get("/services/agriculture/", (req: Request, res: Response) => {
  const activeSubCategory =
    typeof req.query.type === "string"
      ? req.query.type.trim().toLowerCase()
      : "";
  const searchQuery =
    typeof req.query.q === "string" ? normalizeSearchTerm(req.query.q) : "";

  const allAgricultureServices = getActiveAgricultureServices();
  const agricultureServices = filterAgricultureServices(activeSubCategory, searchQuery);
  const selectedSubCategory =
    AGRICULTURE_SUB_CATEGORIES.find(
      (cat) => cat.code.toLowerCase() === activeSubCategory,
    ) ?? AGRICULTURE_SUB_CATEGORIES[0];

  res.render("services/csc_landing", {
    currentPath: "/services/agriculture/",
    cscServices: agricultureServices,
    totalCscCount: allAgricultureServices.length,
    subCategories: AGRICULTURE_SUB_CATEGORIES,
    activeSubCategory,
    selectedSubCategory,
    searchQuery,
    hub: AGRICULTURE_LANDING_HUB,
  });
});

// Canonical alias redirect for PM-KISAN registration
app.get("/services/agriculture/pm-kisan-new-registration/", (_req: Request, res: Response) => {
  res.redirect(301, "/services/agriculture/pm-kisan-registration/");
});

// Reusable dynamic Agriculture & Farmer Support service detail page
app.get("/services/agriculture/:slug/", (req: Request, res: Response) => {
  const rawSlug = typeof req.params.slug === "string" ? req.params.slug : "";
  const service = getAgricultureServiceBySlug(rawSlug);
  if (!service) {
    res.status(404).render("errors/404", {
      currentPath: req.path,
    });
    return;
  }

  const relatedServices = getRelatedAgricultureServices(service, 3);
  res.render("services/csc_detail", {
    currentPath: "/services/agriculture/",
    service,
    relatedServices,
    hub: AGRICULTURE_DETAIL_HUB,
  });
});

// Services listing (with category & query filtering)
app.get("/services/", async (req: Request, res: Response) => {
  const activeCategoryCode =
    typeof req.query.category === "string"
      ? req.query.category.trim().toLowerCase()
      : "";
  const searchQuery =
    typeof req.query.q === "string" ? normalizeSearchTerm(req.query.q) : "";

  const [categories, catalogue] = getDataSourceMode() === "postgres"
    ? await Promise.all([serviceRepository.getCategories(), serviceRepository.getServices()])
    : [Array.from(serviceCategoriesMap.values()).filter((c) => c.is_active), servicesList.filter((s) => s.is_active)];

  let services = [...catalogue];

  if (activeCategoryCode) {
    services = services.filter(
      (s) => s.category.code.toLowerCase() === activeCategoryCode,
    );
  }

  if (searchQuery) {
    services = services.filter((s) => serviceMatchesQuery(s, searchQuery));
  }

  const selectedCategory =
    categories.find((c) => c.code.toLowerCase() === activeCategoryCode) ?? null;

  res.render("services/service_list", {
    currentPath: "/services/",
    services,
    categories,
    activeCategoryCode,
    selectedCategory,
    searchQuery,
  });
});

// Online store product listing (with category, query filtering & sorting)
app.get("/shop/", async (req: Request, res: Response) => {
  const activeCategorySlug =
    typeof req.query.category === "string"
      ? req.query.category.trim().toLowerCase()
      : "";
  const searchQuery =
    typeof req.query.q === "string" ? normalizeSearchTerm(req.query.q) : "";
  const rawSort =
    typeof req.query.sort === "string" ? req.query.sort.trim().toLowerCase() : "";
  const sortBy: ProductSortOption = VALID_PRODUCT_SORTS.has(
    rawSort as ProductSortOption,
  )
    ? (rawSort as ProductSortOption)
    : "default";

  const [categories, allActiveProducts] = getDataSourceMode() === "postgres"
    ? await Promise.all([productRepository.getCategories(), productRepository.getProducts()])
    : [Array.from(productCategoriesMap.values()).filter((c) => c.is_active), productsList.filter((p) => p.is_active)];
  let products = [...allActiveProducts];

  if (activeCategorySlug) {
    products = products.filter(
      (p) => p.category.slug.toLowerCase() === activeCategorySlug,
    );
  }

  if (searchQuery) {
    products = products.filter((p) => productMatchesQuery(p, searchQuery));
  }

  if (sortBy === "price-asc") {
    products.sort((a, b) => Number.parseFloat(a.price) - Number.parseFloat(b.price));
  } else if (sortBy === "price-desc") {
    products.sort((a, b) => Number.parseFloat(b.price) - Number.parseFloat(a.price));
  } else if (sortBy === "name-asc") {
    products.sort((a, b) =>
      a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
    );
  } else if (sortBy === "name-desc") {
    products.sort((a, b) =>
      b.name.localeCompare(a.name, "en", { sensitivity: "base" }),
    );
  }

  const selectedCategory =
    categories.find((c) => c.slug.toLowerCase() === activeCategorySlug) ?? null;

  res.render("store/product_list", {
    currentPath: "/shop/",
    products,
    totalCatalogCount: allActiveProducts.length,
    categories,
    activeCategorySlug,
    selectedCategory,
    searchQuery,
    sortBy,
  });
});

const TRACKING_DETAIL_HUB = {
  basePath: "/track/",
  hubTitle: "Track Application",
  docHelperCopy:
    "Keep your application acknowledgement slip ready before opening the official portal. Never enter passwords, PINs, or OTPs on third-party sites.",
  relatedEyebrow: "More Tracking Guides",
  relatedHeading: "Related Application Tracking Assistance",
  allLabel: "All Tracking Guides",
  safetyNotice: TRACKING_SAFETY_NOTICE,
};

// Track Application (official portal directory, interactive finder, and User Store support)
app.get("/track/", (req: Request, res: Response) => {
  const activeSubCategory =
    typeof req.query.type === "string"
      ? req.query.type.trim().toLowerCase()
      : "";
  const searchQuery =
    typeof req.query.q === "string" ? normalizeSearchTerm(req.query.q) : "";
  const requestedSlug =
    typeof req.query.slug === "string" ? req.query.slug.trim().toLowerCase() : "";

  const allTrackingServices = getActiveTrackingServices();
  const trackingServices = filterTrackingServices(activeSubCategory, searchQuery);
  const selectorCatalog = buildTrackingSelectorCatalog(siteConfig.whatsappNumber);
  const selectedTrackingItem =
    (requestedSlug &&
      selectorCatalog.find((item) => item.slug.toLowerCase() === requestedSlug)) ||
    (activeSubCategory &&
      selectorCatalog.find(
        (item) => item.subCategory.toLowerCase() === activeSubCategory,
      )) ||
    selectorCatalog[0] ||
    null;

  const userStoreAppliedWhatsappUrl = `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(buildUserStoreAppliedWhatsappMessage())}`;

  res.render("services/track", {
    currentPath: "/track/",
    trackingServices,
    totalTrackingCount: allTrackingServices.length,
    subCategories: TRACKING_SUB_CATEGORIES,
    activeSubCategory,
    searchQuery,
    selectorCatalog,
    selectedTrackingItem,
    statusGuide: APPLICATION_STATUS_GUIDE,
    trackingFaqs: TRACKING_PAGE_FAQS,
    safetyNotice: TRACKING_SAFETY_NOTICE,
    unavailablePortalMessage: TRACKING_UNAVAILABLE_PORTAL_MESSAGE,
    userStoreAppliedWhatsappUrl,
  });
});

// Dynamic tracking guide detail pages (redirects canonical reused service items to their hub route)
app.get("/track/:slug/", (req: Request, res: Response) => {
  const rawSlug = typeof req.params.slug === "string" ? req.params.slug : "";
  const service = getTrackingServiceBySlug(rawSlug);
  if (!service) {
    res.status(404).render("errors/404", {
      currentPath: req.path,
    });
    return;
  }

  if (service.isExistingReference && service.canonicalRoute && !service.canonicalRoute.startsWith("/track/")) {
    res.redirect(301, service.canonicalRoute);
    return;
  }

  const relatedServices = getRelatedTrackingServices(service, 3);
  res.render("services/csc_detail", {
    currentPath: "/track/",
    service,
    relatedServices,
    hub: TRACKING_DETAIL_HUB,
  });
});

// Dedicated Contact page route
app.get("/contact/", async (req: Request, res: Response) => {
  const requestedCategory =
    typeof req.query.category === "string"
      ? req.query.category.trim().toLowerCase()
      : "";
  const enquiryCatalog = buildContactEnquiryCatalog(
    servicesList,
    trackingCatalogServiceIds,
  );
  const matchedCat = enquiryCatalog.find((c) => c.code === requestedCategory);
  const defaultCategoryCode = matchedCat ? matchedCat.code : "general";
  const activeCategoryObj =
    enquiryCatalog.find((c) => c.code === defaultCategoryCode) ?? enquiryCatalog[0];

  const contact = await settingRepository.getContactInfo();
  const initialBuild = validateAndBuildContactWhatsapp(
    { categoryCode: defaultCategoryCode },
    enquiryCatalog,
    contact.whatsappNumber,
  );

  res.render("core/contact", {
    currentPath: "/contact/",
    contact,
    enquiryCatalog,
    defaultCategoryCode,
    activeCategoryObj,
    privacyNotice: CONTACT_PRIVACY_NOTICE,
    maxMessageLength: MAX_ENQUIRY_MESSAGE_LENGTH,
    contactFaqs: CONTACT_PAGE_FAQS,
    quickLinks: CONTACT_QUICK_LINKS,
    initialWhatsappPreview: initialBuild.messageText || "",
    initialWhatsappUrl: initialBuild.whatsappUrl || VERIFIED_CONTACT_INFO.whatsappUrl,
  });
});

const PREAUTH_COOKIE_DEV = "UserStorePreAuth";
const PREAUTH_COOKIE_PROD = "__Host-UserStorePreAuth";
const REGISTRATION_RECEIPT_COOKIE_PROD = "__Host-UserStoreRegistrationReceipt";
const PREAUTH_COOKIE_TTL_MS = 30 * 60 * 1000;
let registrationLimiter: LoginRateLimiter | undefined;
let registrationDelivery: EmailVerificationDelivery | undefined;

function getAuthenticationLimiter(): LoginRateLimiter | undefined {
  const hmacKey = process.env.AUTH_RATE_LIMIT_HMAC_KEY || "";
  if (getDataSourceMode() !== "postgres" || Buffer.byteLength(hmacKey, "utf8") < 32) return undefined;
  if (!registrationLimiter) registrationLimiter = new LoginRateLimiter(prisma as never, { hmacKey, maxFailures: 8, windowMs: 15 * 60_000, blockMs: 15 * 60_000 });
  return registrationLimiter;
}

function getAuthenticationService(): AuthenticationService | undefined {
  const limiter = getAuthenticationLimiter();
  return limiter ? new AuthenticationService(prisma as never, { rateLimiter: limiter, sessionService: authenticationSessions }) : undefined;
}

function getPasswordResetService(): PasswordResetService | undefined {
  const limiter = getAuthenticationLimiter();
  const appUrl = (process.env.APP_URL || "").trim();
  if (!limiter || !getRegistrationDelivery().isConfigured()) return undefined;
  try {
    const parsed = new URL(appUrl);
    if (!['http:', 'https:'].includes(parsed.protocol) || (process.env.NODE_ENV === "production" && parsed.protocol !== "https:")) return undefined;
  } catch { return undefined; }
  return new PasswordResetService({ db: prisma as never, limiter, emailDelivery: getRegistrationDelivery(), appUrl });
}


function isSecureRequest(req: Request): boolean {
  return process.env.NODE_ENV === "production" || req.secure;
}

function csrfCookieName(req: Request): string {
  return isSecureRequest(req) ? PREAUTH_COOKIE_PROD : PREAUTH_COOKIE_DEV;
}

function receiptCookieName(req: Request): string {
  return isSecureRequest(req) ? REGISTRATION_RECEIPT_COOKIE_PROD : REGISTRATION_CONFIRMATION_COOKIE;
}

function getRegistrationDelivery(): EmailVerificationDelivery {
  if (!registrationDelivery) {
    registrationDelivery = process.env.NODE_ENV === "test" && process.env.USER_STORE_REGISTRATION_TEST_EMAIL === "1"
      ? new TestEmailDelivery()
      : new UnconfiguredEmailDelivery();
  }
  return registrationDelivery;
}

function getRegistrationService(): CustomerRegistrationService {
  const hmacKey = process.env.AUTH_RATE_LIMIT_HMAC_KEY || "";
  if (Buffer.byteLength(hmacKey, "utf8") < 32) throw new RegistrationUnavailableError();
  if (!registrationLimiter) registrationLimiter = new LoginRateLimiter(prisma as never, { hmacKey, maxFailures: 8, windowMs: 15 * 60_000, blockMs: 15 * 60_000 });
  const appUrl = (process.env.APP_URL || "").trim().replace(/\/+$/, "");
  let parsedAppUrl: URL;
  try { parsedAppUrl = new URL(appUrl); } catch { throw new RegistrationUnavailableError(); }
  if (!appUrl || !["http:", "https:"].includes(parsedAppUrl.protocol) ||
      (process.env.NODE_ENV === "production" && parsedAppUrl.protocol !== "https:") ||
      process.env.REGISTRATION_LEGAL_DOCUMENTS_APPROVED !== "true") throw new RegistrationUnavailableError();
  return new CustomerRegistrationService({ db: prisma as never, limiter: registrationLimiter, emailDelivery: getRegistrationDelivery(), appUrl,
    logSink: (entry) => console.info(JSON.stringify(entry)) });
}

function registrationOriginAllowed(req: Request): boolean {
  const configured = (process.env.APP_URL || "").trim();
  const expectedOrigin = configured ? new URL(configured).origin : `${req.protocol}://${req.get("host") || ""}`;
  const suppliedOrigin = req.get("origin");
  let candidate = suppliedOrigin;
  if (!candidate) {
    const referer = req.get("referer");
    if (referer) { try { candidate = new URL(referer).origin; } catch { return false; } }
  }
  if (!candidate || candidate === "null") return false;
  try { return new URL(candidate).origin === expectedOrigin; } catch { return false; }
}

function setPreAuthCookie(req: Request, res: Response, cookie: string): void {
  res.cookie(csrfCookieName(req), cookie, { httpOnly: true, secure: isSecureRequest(req), sameSite: "strict", path: "/", maxAge: PREAUTH_COOKIE_TTL_MS });
}

function makeRegistrationPage(req: Request, res: Response, options: { notice?: string; unavailable?: boolean; errors?: Record<string, string>; values?: Record<string, unknown>; customerId?: string } = {}): void {
  res.setHeader("Cache-Control", "no-store, private");
  let csrfToken = "";
  let unavailable = Boolean(options.unavailable);
  try {
    const generated = createPreAuthCsrfToken();
    csrfToken = generated.formToken;
    setPreAuthCookie(req, res, generated.cookie);
  } catch { unavailable = true; }
  res.status(options.errors ? 400 : 200).render("core/register", {
    currentPath: "/register/", csrfToken, errors: options.errors ?? {}, values: options.values ?? {},
    notice: options.notice ?? "", unavailable, customerId: options.customerId ?? "",
    googleAuthEnabled: getDataSourceMode() === "postgres" && isGoogleOAuthConfigured(),
    legalDocumentsApproved: process.env.NODE_ENV === "production" && process.env.REGISTRATION_LEGAL_DOCUMENTS_APPROVED === "true",
  });
}

function allowedRegistrationFields(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) return {};
  const data = body as Record<string, unknown>;
  // Explicit allow-list: fields such as role, isActive and isEmailVerified are never forwarded.
  return Object.fromEntries(["fullName", "mobileNumber", "email", "villageOrTown", "district", "state", "pinCode", "address", "password", "confirmPassword", "acceptTerms"].map((key) => [key, data[key]]));
}

app.get("/register/", (req: Request, res: Response) => {
  const unavailable = getDataSourceMode() !== "postgres" || !process.env.APP_URL ||
    Buffer.byteLength(process.env.PREAUTH_CSRF_HMAC_KEY || "", "utf8") < 32 ||
    Buffer.byteLength(process.env.AUTH_RATE_LIMIT_HMAC_KEY || "", "utf8") < 32 ||
    !getRegistrationDelivery().isConfigured() || process.env.REGISTRATION_LEGAL_DOCUMENTS_APPROVED !== "true";
  makeRegistrationPage(req, res, { unavailable });
});

app.post("/register/", async (req: Request, res: Response) => {
  res.setHeader("Cache-Control", "no-store, private");
  if (!registrationOriginAllowed(req)) { res.status(403).send("Request could not be verified."); return; }
  const csrfCookie = readCookie(req.get("cookie"), csrfCookieName(req));
  const csrfToken = typeof req.body?.csrfToken === "string" ? req.body.csrfToken : undefined;
  if (!verifyPreAuthCsrf(csrfCookie, csrfToken)) { res.status(403).send("Request could not be verified."); return; }
  const fields = allowedRegistrationFields(req.body);
  const safeValues = Object.fromEntries(["fullName", "mobileNumber", "email", "villageOrTown", "district", "state", "pinCode", "address", "acceptTerms"].map((key) => [key, typeof fields[key] === "string" ? fields[key] : ""])) as Record<string, unknown>;
  try {
    if (getDataSourceMode() !== "postgres") throw new RegistrationUnavailableError();
    const service = getRegistrationService();
    const emailAttempt = typeof fields.email === "string" && fields.email.trim() ? fields.email.trim().normalize("NFC").toLowerCase() : "invalid";
    await service.consumeRegistrationAttempt(emailAttempt, req.ip || "unknown");
    const registration = validateRegistrationInput(fields);
    const result = await service.register(registration, req.ip || "unknown", true);
    // Issue a same-shaped opaque receipt cookie on duplicate acknowledgements. Only a
    // hash persisted for a newly created account resolves to a customer ID.
    const receiptToken = result.receiptToken ?? createOpaqueToken();
    res.cookie(receiptCookieName(req), receiptToken, { httpOnly: true, secure: isSecureRequest(req), sameSite: "strict", path: "/", maxAge: REGISTRATION_CONFIRMATION_TTL_MS });
    res.redirect(303, "/register/complete/");
  } catch (error) {
    if (error instanceof RegistrationValidationError) { makeRegistrationPage(req, res, { errors: error.fields as Record<string, string>, values: safeValues }); return; }
    if (error instanceof RegistrationRateLimitedError) { makeRegistrationPage(req, res, { notice: "Your request could not be completed right now. Please try again later.", unavailable: true }); return; }
    if (error instanceof RegistrationUnavailableError) { makeRegistrationPage(req, res, { notice: "Registration is temporarily unavailable. No account was created and no email was sent.", unavailable: true }); return; }
    console.info(JSON.stringify({ event: "registration.database_unavailable", occurredAt: new Date().toISOString() }));
    makeRegistrationPage(req, res, { notice: "We could not complete your request right now. Please try again later.", unavailable: true });
  }
});

app.get("/register/complete/", async (req: Request, res: Response) => {
  res.setHeader("Cache-Control", "no-store, private");
  const receipt = readCookie(req.get("cookie"), receiptCookieName(req));
  let customerId = "";
  if (receipt && getDataSourceMode() === "postgres") {
    try { customerId = (await getRegistrationService().getConfirmation(receipt))?.customerId ?? ""; }
    catch { /* Generic confirmation remains available during database errors. */ }
  }
  makeRegistrationPage(req, res, { notice: "If your request was eligible, email verification instructions will be sent when delivery is available.", customerId });
});

app.post("/register/resend/", async (req: Request, res: Response) => {
  res.setHeader("Cache-Control", "no-store, private");
  if (!registrationOriginAllowed(req)) { res.status(403).send("Request could not be verified."); return; }
  if (!verifyPreAuthCsrf(readCookie(req.get("cookie"), csrfCookieName(req)), typeof req.body?.csrfToken === "string" ? req.body.csrfToken : undefined)) { res.status(403).send("Request could not be verified."); return; }
  if (getDataSourceMode() === "postgres") {
    try { await getRegistrationService().requestResend(typeof req.body?.email === "string" ? req.body.email : "", req.ip || "unknown"); } catch { /* Generic response. */ }
  }
  makeRegistrationPage(req, res, { notice: "If the account is eligible, verification instructions may be sent. Check your inbox when available." });
});

app.post("/register/verify/", async (req: Request, res: Response) => {
  res.setHeader("Cache-Control", "no-store, private");
  if (!registrationOriginAllowed(req)) { res.status(403).send("Request could not be verified."); return; }
  if (!verifyPreAuthCsrf(readCookie(req.get("cookie"), csrfCookieName(req)), typeof req.body?.csrfToken === "string" ? req.body.csrfToken : undefined)) { res.status(403).send("Request could not be verified."); return; }
  let verified = false;
  if (getDataSourceMode() === "postgres") {
    try { verified = await getRegistrationService().verifyEmail(typeof req.body?.token === "string" ? req.body.token : ""); }
    catch { /* Keep infrastructure failure separate from invalid/expired token response. */ }
  }
  res.status(200).render("core/verify_email", { currentPath: "/register/", verified });
});

app.get("/register/verify/", (req: Request, res: Response) => {
  res.setHeader("Cache-Control", "no-store, private");
  const token = typeof req.query.token === "string" && /^[A-Za-z0-9_-]{43}$/.test(req.query.token) ? req.query.token : "";
  let csrfToken = "";
  try { const generated = createPreAuthCsrfToken(); csrfToken = generated.formToken; setPreAuthCookie(req, res, generated.cookie); } catch { /* POST fails closed. */ }
  res.render("core/verify_email", { currentPath: "/register/", verificationForm: Boolean(token), token, csrfToken, verified: false });
});

// Payment webhook placeholder (matches Django payments/views.py)
app.post("/payments/webhook/", (_req: Request, res: Response) => {
  res
    .status(501)
    .json({ detail: "Payment webhook integration is not configured." });
});

// Stubbed Django Admin routes (kept per backend contract)
app.all(/^\/admin(\/.*)?$/, (_req: Request, res: Response) => {
  res.status(501).json({ error: "Not yet migrated" });
});

// Robots.txt for search engine crawling guidance
app.get("/robots.txt", (req: Request, res: Response) => {
  const configuredBase = (process.env.APP_URL || "").trim().replace(/\/+$/, "");
  const hostHeader = req.get("host");
  const baseUrl = configuredBase || (hostHeader ? `${req.protocol}://${hostHeader}` : "");
  const lines = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /admin/",
    "Disallow: /payments/",
    "Disallow: /search/",
  ];
  if (baseUrl) {
    lines.push(`Sitemap: ${baseUrl}/sitemap.xml`);
  }
  res.type("text/plain").send(`${lines.join("\n")}\n`);
});

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Dynamic Sitemap XML covering active hubs, store, tracking, contact, and detail routes
app.get("/sitemap.xml", (req: Request, res: Response) => {
  const configuredBase = (process.env.APP_URL || "").trim().replace(/\/+$/, "");
  const hostHeader = req.get("host");
  const baseUrl =
    configuredBase ||
    (hostHeader ? `${req.protocol}://${hostHeader}` : "http://127.0.0.1:3000");

  const pathSet = new Set<string>([
    "/",
    "/services/",
    "/services/csc/",
    "/services/rto/",
    "/services/id-cards/",
    "/services/printing/",
    "/services/card-pdf/",
    "/services/banking-utility/",
    "/services/agriculture/",
    "/shop/",
    "/track/",
    "/contact/",
  ]);

  for (const s of getActiveCscServices()) pathSet.add(`/services/csc/${s.slug}/`);
  for (const s of getActiveRtoServices()) pathSet.add(`/services/rto/${s.slug}/`);
  for (const s of getActiveIdCardsServices()) pathSet.add(`/services/id-cards/${s.slug}/`);
  for (const s of getActivePrintingServices()) pathSet.add(`/services/printing/${s.slug}/`);
  for (const s of getActiveCardPdfServices()) {
    if (!s.isExistingReference) pathSet.add(`/services/card-pdf/${s.slug}/`);
  }
  for (const s of getActiveBankingUtilityServices()) {
    pathSet.add(`/services/banking-utility/${s.slug}/`);
  }
  for (const s of getActiveAgricultureServices()) {
    pathSet.add(`/services/agriculture/${s.slug}/`);
  }
  for (const s of getActiveTrackingServices()) {
    if (!s.isExistingReference) pathSet.add(`/track/${s.slug}/`);
  }

  const urlsXml = Array.from(pathSet)
    .map(
      (routePath) =>
        `  <url>\n    <loc>${escapeXml(`${baseUrl}${routePath}`)}</loc>\n  </url>`,
    )
    .join("\n");

  res
    .type("application/xml")
    .send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`,
    );
});

// Health and readiness endpoints must be registered before the catch-all 404.
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.get("/api/ready", async (_req: Request, res: Response) => {
  const mode = getDataSourceMode();
  if (mode === "postgres") {
    try {
      if (typeof prisma.$queryRaw !== "function") throw new Error("PostgreSQL client is unavailable");
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: "ready", mode: "postgres" });
    } catch {
      res.status(503).json({ status: "unavailable", error: "Database not ready or unreachable" });
    }
  } else {
    res.json({ status: "ready", mode: "static" });
  }
});

// Branded 404 page
app.use((req: Request, res: Response) => {
  if (req.path.startsWith("/api/")) {
    res.status(404).json({ error: "Endpoint not found" });
    return;
  }
  res.status(404).render("errors/404", {
    currentPath: req.path,
  });
});

// Branded 500 error page (never leaks stack traces)
app.use((_err: unknown, req: Request, res: Response, _next: NextFunction) => {
  if (req.path.startsWith("/api/")) {
    res.status(500).json({ error: "Internal server error" });
    return;
  }
  res.status(500).render("errors/500", {
    currentPath: "",
  });
});

export { app };

if (process.env.USER_STORE_DISABLE_LISTEN !== "1") {
  if (getDataSourceMode() === "postgres" && process.env.AUTH_MAINTENANCE_ENABLED === "true" && process.env.NODE_ENV !== "test") {
    startAuthenticationMaintenanceScheduler(prisma as never);
  }
  const server = app.listen(PORT, HOST, () => {
    console.log(`User Store server listening on http://${HOST}:${PORT}`);
  });
  for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => {
    server.close(() => { void disconnectDatabase(); });
  });
}
