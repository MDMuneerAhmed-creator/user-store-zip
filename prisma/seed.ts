import { prisma } from "../src/db/client.js";
import {
  serviceCategoriesMap,
  servicesList,
  productCategoriesMap,
  productsList,
  promotionsList,
} from "../src/data/store.js";
import { OFFICIAL_PORTALS_REGISTRY } from "../src/data/official_portals.js";

async function main() {
  console.log("[User Store Seed] Starting idempotent catalogue seed migration...");

  // 1. Seed Service Categories (8 categories)
  for (const [id, cat] of serviceCategoriesMap.entries()) {
    await prisma.serviceCategory.upsert({
      where: { code: cat.code },
      update: {
        name: cat.name,
        description: cat.description,
        isActive: cat.is_active,
      },
      create: {
        id: cat.id,
        code: cat.code,
        name: cat.name,
        description: cat.description,
        isActive: cat.is_active,
      },
    });
  }
  console.log(`[User Store Seed] Upserted ${serviceCategoriesMap.size} service categories.`);

  // 2. Seed Product Categories (3 categories)
  for (const [id, cat] of productCategoriesMap.entries()) {
    await prisma.productCategory.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        isActive: cat.is_active,
      },
      create: {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        isActive: cat.is_active,
      },
    });
  }
  console.log(`[User Store Seed] Upserted ${productCategoriesMap.size} product categories.`);

  // 3. Seed Official Portals (36 portals)
  for (const portal of OFFICIAL_PORTALS_REGISTRY) {
    await prisma.officialPortal.upsert({
      where: { url: portal.url },
      update: {
        name: portal.name,
        category: portal.category,
        verificationStatus: portal.verificationStatus,
        notes: portal.notes || null,
      },
      create: {
        name: portal.name,
        url: portal.url,
        category: portal.category,
        verificationStatus: portal.verificationStatus,
        notes: portal.notes || null,
      },
    });
  }
  console.log(`[User Store Seed] Upserted ${OFFICIAL_PORTALS_REGISTRY.length} official portals.`);

  // 4. Seed Services (144 indexed entries including hub cards)
  for (const service of servicesList) {
    const slug = service.slug || `service-${service.id}`;
    await prisma.service.upsert({
      where: { id: service.id },
      update: {
        categoryId: service.category.id,
        slug,
        detailHref: service.detailHref || null,
        subCategory: service.subCategory || null,
        name: service.name,
        description: service.description,
        indicativeFee: service.indicative_fee,
        pricingText: service.pricingText || null,
        processingMode: service.processing_mode || "MANUAL",
        processingModeDisplay: service.processing_mode_display || "Manual Processing",
        requiredDocuments: service.required_documents || "None",
        keywords: service.keywords || null,
        verificationStatus: service.verificationStatus || null,
        isActive: service.is_active,
      },
      create: {
        id: service.id,
        categoryId: service.category.id,
        slug,
        detailHref: service.detailHref || null,
        subCategory: service.subCategory || null,
        name: service.name,
        description: service.description,
        indicativeFee: service.indicative_fee,
        pricingText: service.pricingText || null,
        processingMode: service.processing_mode || "MANUAL",
        processingModeDisplay: service.processing_mode_display || "Manual Processing",
        requiredDocuments: service.required_documents || "None",
        keywords: service.keywords || null,
        verificationStatus: service.verificationStatus || null,
        isActive: service.is_active,
      },
    });
  }
  console.log(`[User Store Seed] Upserted ${servicesList.length} service records.`);

  // 5. Seed Products (4 active products)
  for (const product of productsList) {
    // Parse numeric price to paise if possible
    let pricePaise = 0;
    const cleanPrice = product.price.replace(/[^0-9.]/g, "");
    if (cleanPrice) {
      const parsed = Number.parseFloat(cleanPrice);
      if (!Number.isNaN(parsed)) {
        pricePaise = Math.round(parsed * 100);
      }
    }

    await prisma.product.upsert({
      where: { sku: product.sku },
      update: {
        categoryId: product.category.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        price: product.price,
        pricePaise,
        stockQuantity: product.stock_quantity,
        imageUrl: product.image_url,
        imageAlt: product.image_alt || product.name,
        keywords: product.keywords || null,
        isActive: product.is_active,
      },
      create: {
        id: product.id,
        categoryId: product.category.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        sku: product.sku,
        price: product.price,
        pricePaise,
        stockQuantity: product.stock_quantity,
        imageUrl: product.image_url,
        imageAlt: product.image_alt || product.name,
        keywords: product.keywords || null,
        isActive: product.is_active,
      },
    });
  }
  console.log(`[User Store Seed] Upserted ${productsList.length} product records.`);

  // 6. Seed Promotion Campaigns
  for (const promo of promotionsList) {
    await prisma.promotionCampaign.upsert({
      where: { id: promo.id },
      update: {
        kicker: promo.kicker,
        title: promo.title,
        description: promo.description,
        ctaLabel: promo.ctaLabel,
        href: promo.href,
        imageUrl: promo.image_url,
        imageAlt: promo.image_alt,
        isActive: promo.is_active,
      },
      create: {
        id: promo.id,
        kicker: promo.kicker,
        title: promo.title,
        description: promo.description,
        ctaLabel: promo.ctaLabel,
        href: promo.href,
        imageUrl: promo.image_url,
        imageAlt: promo.image_alt,
        isActive: promo.is_active,
      },
    });
  }
  console.log(`[User Store Seed] Upserted ${promotionsList.length} promotion campaigns.`);

  console.log("[User Store Seed] Database seed migration completed successfully.");
}

main()
  .catch((e) => {
    console.error("[User Store Seed Error]:", e);
    process.exit(1);
  })
  .finally(async () => {
    try {
      await prisma.$disconnect();
    } catch {
      // ignore if unconfigured
    }
  });
