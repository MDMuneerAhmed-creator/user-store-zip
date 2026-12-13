import "dotenv/config";
import { prisma } from "../src/db/client.js";
import { disconnectDatabase } from "../src/db/client.js";
import { serviceCategoriesMap, servicesList, productCategoriesMap, productsList, promotionsList } from "../src/data/store.js";
import { OFFICIAL_PORTALS_REGISTRY } from "../src/data/official_portals.js";
import { VERIFIED_CONTACT_INFO } from "../src/data/contact.js";

function validateCatalogueMappings(): void {
  const unique = (values: string[], label: string) => {
    if (new Set(values).size !== values.length) throw new Error(`Duplicate ${label} in seed source`);
  };
  unique([...serviceCategoriesMap.values()].map((x) => String(x.id)), "service category ID");
  unique([...serviceCategoriesMap.values()].map((x) => x.code), "service category code");
  unique([...productCategoriesMap.values()].map((x) => String(x.id)), "product category ID");
  unique([...productCategoriesMap.values()].map((x) => x.slug), "product category slug");
  unique(servicesList.map((x) => String(x.id)), "service ID");
  unique(servicesList.map((x) => x.slug || `service-${x.id}`), "service slug");
  unique(productsList.map((x) => x.sku), "product SKU");
  unique(productsList.map((x) => x.slug), "product slug");
  unique(OFFICIAL_PORTALS_REGISTRY.map((x) => x.url), "portal URL");
  unique(promotionsList.map((x) => String(x.id)), "promotion ID");
  const serviceCategoryIds = new Set([...serviceCategoriesMap.values()].map((x) => x.id));
  const productCategoryIds = new Set([...productCategoriesMap.values()].map((x) => x.id));
  for (const service of servicesList) if (!serviceCategoryIds.has(service.category.id)) throw new Error(`Service ${service.id} maps to missing category`);
  for (const product of productsList) {
    if (!productCategoryIds.has(product.category.id)) throw new Error(`Product ${product.sku} maps to missing category`);
    const numericPrice = Number(product.price.replace(/[^0-9.]/g, ""));
    if (!Number.isFinite(numericPrice) || numericPrice < 0 || !Number.isSafeInteger(Math.round(numericPrice * 100))) throw new Error(`Invalid price mapping for product ${product.sku}`);
    if (!Number.isSafeInteger(product.stock_quantity) || product.stock_quantity < 0) throw new Error(`Invalid stock mapping for product ${product.sku}`);
  }
}

export async function seedCatalogue() {
  validateCatalogueMappings();
  if (typeof prisma.$transaction !== "function") throw new Error("Catalogue seed requires DATA_SOURCE=postgres and a valid PostgreSQL connection.");
  console.log("[User Store Seed] Applying atomic, insert-only catalogue seed...");
  await prisma.$transaction(async (tx) => {
    for (const cat of serviceCategoriesMap.values()) {
      const existing = await tx.serviceCategory.findUnique({ where: { code: cat.code } });
      if (!existing) await tx.serviceCategory.create({ data: { id: cat.id, code: cat.code, name: cat.name, description: cat.description, isActive: cat.is_active } });
    }
    for (const cat of productCategoriesMap.values()) {
      const existing = await tx.productCategory.findUnique({ where: { slug: cat.slug } });
      if (!existing) await tx.productCategory.create({ data: { id: cat.id, name: cat.name, slug: cat.slug, isActive: cat.is_active } });
    }
    for (const portal of OFFICIAL_PORTALS_REGISTRY) {
      const existing = await tx.officialPortal.findUnique({ where: { url: portal.url } });
      if (!existing) await tx.officialPortal.create({ data: { name: portal.portalName, url: portal.url, category: portal.serviceCategories.join(","), verificationStatus: portal.verificationStatus, notes: portal.notes || null } });
    }
    for (const service of servicesList) {
      const existing = await tx.service.findUnique({ where: { id: service.id } });
      if (!existing) await tx.service.create({ data: { id: service.id, categoryId: service.category.id, slug: service.slug || `service-${service.id}`, detailHref: service.detailHref || null, subCategory: service.subCategory || null, name: service.name, description: service.description, indicativeFee: service.indicative_fee, pricingText: service.pricingText || null, processingMode: service.processing_mode || "MANUAL", processingModeDisplay: service.processing_mode_display || "Manual Processing", requiredDocuments: service.required_documents || "None", keywords: service.keywords || null, verificationStatus: service.verificationStatus || null, isActive: service.is_active } });
    }
    for (const product of productsList) {
      const existing = await tx.product.findUnique({ where: { sku: product.sku } });
      if (!existing) {
        const pricePaise = Math.round(Number(product.price.replace(/[^0-9.]/g, "")) * 100);
        await tx.product.create({ data: { id: product.id, categoryId: product.category.id, name: product.name, slug: product.slug, description: product.description, sku: product.sku, price: product.price, pricePaise, stockQuantity: product.stock_quantity, imageUrl: product.image_url, imageAlt: product.image_alt || product.name, keywords: product.keywords || null, isActive: product.is_active } });
      }
    }
    for (const promo of promotionsList) {
      const existing = await tx.promotionCampaign.findUnique({ where: { id: promo.id } });
      if (!existing) await tx.promotionCampaign.create({ data: { id: promo.id, kicker: promo.kicker, title: promo.title, description: promo.description, ctaLabel: promo.ctaLabel, href: promo.href, imageUrl: promo.image_url, imageAlt: promo.image_alt, isActive: promo.is_active } });
    }
    const contactSetting = await tx.businessSetting.findUnique({ where: { settingKey: "contact_info" } });
    if (!contactSetting) await tx.businessSetting.create({ data: { settingKey: "contact_info", settingValueJson: JSON.stringify(VERIFIED_CONTACT_INFO), description: "Public business contact details" } });
    // Imported explicit IDs need sequence advancement before subsequent generated records.
    for (const table of ["service_categories", "product_categories", "services", "products", "promotion_campaigns"] as const) {
      await tx.$executeRaw`SELECT setval(pg_get_serial_sequence(${`public.${table}`}, 'id'), GREATEST(COALESCE((SELECT MAX(id) FROM ${Prisma.raw(`public.${table}`)}), 1), 1), EXISTS (SELECT 1 FROM ${Prisma.raw(`public.${table}`)}))`;
    }
  }, { isolationLevel: "Serializable", maxWait: 5000, timeout: 30000 });
  console.log(`[User Store Seed] Verified ${servicesList.length} services, ${productsList.length} products and ${OFFICIAL_PORTALS_REGISTRY.length} portals; existing rows preserved.`);
}

import { Prisma } from "@prisma/client";
if (process.env.USER_STORE_RUN_SEED === "1") seedCatalogue().catch(() => {
  console.error("[User Store Seed Error] Seed failed; transaction rolled back. See database logs for diagnostic details.");
  process.exitCode = 1;
}).finally(async () => { await disconnectDatabase(); });
