import {
  Product,
  Service,
  productsList,
  servicesList,
} from "./store.js";

export function normalizeSearchTerm(input: string): string {
  return input.trim().replace(/\s+/g, " ");
}

export function normalizeTextForSearch(input: string): string {
  return input.trim().replace(/\s+/g, " ").toLowerCase();
}

const GENERIC_EXCLUDED_TERMS = new Set([
  "user",
  "store",
  "available",
  "customer",
  "assistance",
  "quality",
  "use",
  "best",
]);

export function calculateProductScore(product: Product, rawQuery: string): number {
  const q = normalizeSearchTerm(rawQuery).toLowerCase();
  if (!q) return 0;

  const qWords = q.split(/\s+/).filter((w) => !GENERIC_EXCLUDED_TERMS.has(w));
  if (qWords.length === 0) return 0;

  const nameNorm = normalizeTextForSearch(product.name);
  const skuNorm = normalizeTextForSearch(product.sku);
  const catNorm = normalizeTextForSearch(product.category.name);
  const descNorm = normalizeTextForSearch(product.description);
  const kwNorm = normalizeTextForSearch(product.keywords ?? "");

  // 1. Exact product or service name match: 100 points
  if (nameNorm === q || nameNorm === qWords.join(" ")) {
    return 100;
  }

  // 2. Name starts with the search query: 80 points
  if (nameNorm.startsWith(q)) {
    return 80;
  }

  // 3. Individual name word starts with the query: 60 points
  const nameWords = nameNorm.split(/\s+/).filter(Boolean);
  const matchesWordPrefix = qWords.some((qw) =>
    nameWords.some((nw) => nw.startsWith(qw))
  );
  if (matchesWordPrefix) {
    return 60;
  }

  // 4. SKU match: 55 points
  if (
    skuNorm &&
    (skuNorm === q || skuNorm.startsWith(q) || q.startsWith(skuNorm))
  ) {
    return 55;
  }

  // 5. Relevant keyword match: 40 points
  const kwWords = kwNorm.split(/[\s,]+/).filter(Boolean);
  if (
    qWords.some((qw) => kwWords.some((kw) => kw === qw || kw.startsWith(qw)))
  ) {
    return 40;
  }

  // 6. Category match: 25 points
  const catWords = catNorm.split(/\s+/).filter(Boolean);
  if (
    catNorm.includes(q) ||
    qWords.some((qw) => catWords.some((cw) => cw.startsWith(qw)))
  ) {
    return 25;
  }

  // 7. Description match: 10 points (Restricted for short queries <= 3 chars)
  if (q.length > 3) {
    const nonGenericQWords = qWords.filter(
      (qw) => !GENERIC_EXCLUDED_TERMS.has(qw)
    );
    if (nonGenericQWords.length > 0 && descNorm.includes(q)) {
      return 10;
    }
  }

  return 0;
}

function normalizeLicenceSpelling(input: string): string {
  return input.replace(/\blicenses?\b/gi, (m) =>
    m.toLowerCase().endsWith("s") ? "licences" : "licence",
  );
}

const TRACKING_INTENT_TOKENS = new Set([
  "track",
  "tracking",
  "status",
  "check",
  "enquiry",
  "inquiry",
  "delay",
  "delayed",
  "rejection",
  "rejected",
  "claim",
  "installment",
  "beneficiary",
  "follow",
]);

function applyTrackingIntentPriority(
  score: number,
  service: Service,
  qWords: string[],
): number {
  if (score <= 0 || service.category.code !== "tracking") return score;
  const hasTrackingIntent = qWords.some((qw) =>
    TRACKING_INTENT_TOKENS.has(qw) || qw.startsWith("track") || qw.startsWith("stat"),
  );
  if (hasTrackingIntent) return score;
  return Math.max(1, score - 12);
}

export function calculateServiceScore(service: Service, rawQuery: string): number {
  const q = normalizeLicenceSpelling(normalizeSearchTerm(rawQuery).toLowerCase());
  if (!q) return 0;

  const qWords = q.split(/\s+/).filter((w) => !GENERIC_EXCLUDED_TERMS.has(w));
  if (qWords.length === 0) return 0;

  const nameNorm = normalizeLicenceSpelling(normalizeTextForSearch(service.name));
  const catNorm = normalizeLicenceSpelling(normalizeTextForSearch(service.category.name));
  const descNorm = normalizeLicenceSpelling(normalizeTextForSearch(service.description));
  const kwNorm = normalizeLicenceSpelling(normalizeTextForSearch(service.keywords ?? ""));
  const slugNorm = normalizeLicenceSpelling(
    normalizeTextForSearch((service.slug ?? "").replace(/-/g, " ")),
  );

  // 1. Exact name match: 100 points
  if (nameNorm === q || nameNorm === qWords.join(" ")) {
    return applyTrackingIntentPriority(100, service, qWords);
  }

  // 2. Name starts with the search query: 85 points
  if (nameNorm.startsWith(q)) {
    return applyTrackingIntentPriority(85, service, qWords);
  }

  const nameWordsKeepHyphen = nameNorm.split(/[\s/(),.]+/).filter(Boolean);
  const nameWordsSplitHyphen = nameNorm.split(/[\s/(),.-]+/).filter(Boolean);
  const nameWords = Array.from(new Set([...nameWordsKeepHyphen, ...nameWordsSplitHyphen]));

  const kwWordsKeepHyphen = kwNorm.split(/[\s,/()]+/).filter(Boolean);
  const kwWordsSplitHyphen = kwNorm.split(/[\s,/()-]+/).filter(Boolean);
  const kwWords = Array.from(new Set([...kwWordsKeepHyphen, ...kwWordsSplitHyphen]));

  const slugWords = slugNorm.split(/\s+/).filter(Boolean);
  const combinedNameKw = [...nameWords, ...slugWords, ...kwWords];

  const matchedNameCount = qWords.filter((qw) =>
    nameWords.some((nw) => nw.startsWith(qw) || nw === qw),
  ).length;
  const matchedCombinedCount = qWords.filter((qw) =>
    combinedNameKw.some((tw) => tw.startsWith(qw) || tw === qw),
  ).length;

  // 3. All query words match name words: 75 points
  if (matchedNameCount === qWords.length) {
    return applyTrackingIntentPriority(75, service, qWords);
  }

  // 4. All query words match across name + slug + keywords: 65 points
  if (matchedCombinedCount === qWords.length) {
    return applyTrackingIntentPriority(65, service, qWords);
  }

  // 5. Partial name word prefix match (single-word or partial multi-word)
  if (matchedNameCount > 0) {
    const base = qWords.length === 1 ? 60 : 35 + matchedNameCount * 10;
    return applyTrackingIntentPriority(base, service, qWords);
  }

  // 6. Relevant keyword match: 40 points
  if (matchedCombinedCount > 0) {
    return applyTrackingIntentPriority(40, service, qWords);
  }

  // 7. Category match: 25 points
  const catWords = catNorm.split(/\s+/).filter(Boolean);
  if (
    catNorm.includes(q) ||
    qWords.some((qw) => catWords.some((cw) => cw.startsWith(qw)))
  ) {
    return applyTrackingIntentPriority(25, service, qWords);
  }

  // 8. Description match: 10 points
  if (q.length > 3) {
    const nonGenericQWords = qWords.filter(
      (qw) => !GENERIC_EXCLUDED_TERMS.has(qw)
    );
    if (nonGenericQWords.length > 0 && descNorm.includes(q)) {
      return applyTrackingIntentPriority(10, service, qWords);
    }
  }

  return 0;
}

export function productMatchesQuery(product: Product, rawQuery: string): boolean {
  return calculateProductScore(product, rawQuery) > 0;
}

export function serviceMatchesQuery(service: Service, rawQuery: string): boolean {
  return calculateServiceScore(service, rawQuery) > 0;
}

export interface UnifiedSearchResults {
  query: string;
  products: Product[];
  services: Service[];
  destination: "store" | "services" | "unified" | "empty";
}

export function runUnifiedSearch(rawQuery: string, productCatalogue: Product[] = productsList, serviceCatalogue: Service[] = servicesList): UnifiedSearchResults {
  const query = normalizeSearchTerm(rawQuery);
  if (!query) {
    return {
      query: "",
      products: [],
      services: [],
      destination: "empty",
    };
  }

  const scoredProducts = productCatalogue
    .filter((p) => p.is_active)
    .map((p) => ({ product: p, score: calculateProductScore(p, query) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const scoredServices = serviceCatalogue
    .filter((s) => s.is_active)
    .map((s) => ({ service: s, score: calculateServiceScore(s, query) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const products = scoredProducts.map((item) => item.product);
  const services = scoredServices.map((item) => item.service);

  let destination: UnifiedSearchResults["destination"] = "empty";
  if (products.length > 0 && services.length === 0) {
    destination = "store";
  } else if (services.length > 0 && products.length === 0) {
    destination = "services";
  } else if (products.length > 0 && services.length > 0) {
    destination = "unified";
  }

  return {
    query,
    products,
    services,
    destination,
  };
}
