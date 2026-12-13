import { prisma } from "../db/client.js";
import { getDataSourceMode } from "../config/dataSource.js";
import {
  serviceCategoriesMap,
  servicesList,
  promotionsList,
  ServiceCategory,
  Service,
  PromotionCampaign,
} from "../data/store.js";

export const serviceRepository = {
  async getCategories(): Promise<ServiceCategory[]> {
    const mode = getDataSourceMode();
    if (mode === "postgres") {
      if (typeof prisma.serviceCategory?.findMany !== "function") throw new Error("PostgreSQL repository is not initialized");
      try {
        const records = await prisma.serviceCategory.findMany({
          where: { isActive: true },
          orderBy: { id: "asc" },
        });
        return records.map((r) => ({
          id: r.id,
          code: r.code as any,
          name: r.name,
          description: r.description,
          is_active: r.isActive,
        }));
      } catch (error) {
        console.error("[ServiceRepo] PostgreSQL category query failed");
        throw error;
      }
    }
    return Array.from(serviceCategoriesMap.values()).filter((c) => c.is_active);
  },

  async getServices(): Promise<Service[]> {
    const mode = getDataSourceMode();
    if (mode === "postgres") {
      if (typeof prisma.service?.findMany !== "function") throw new Error("PostgreSQL repository is not initialized");
      try {
        const records = await prisma.service.findMany({
          where: { isActive: true },
          include: { category: true },
          orderBy: { id: "asc" },
        });
        return records.map((r) => ({
          id: r.id,
          categoryId: r.categoryId,
          category: {
            id: r.category.id,
            code: r.category.code as any,
            name: r.category.name,
            description: r.category.description,
            is_active: r.category.isActive,
          },
          slug: r.slug || undefined,
          detailHref: r.detailHref || undefined,
          subCategory: r.subCategory || undefined,
          name: r.name,
          description: r.description,
          indicative_fee: r.indicativeFee,
          pricingText: r.pricingText || undefined,
          processing_mode: (r.processingMode as any) || "MANUAL",
          processing_mode_display: r.processingModeDisplay || "Manual Processing",
          required_documents: r.requiredDocuments || "None",
          keywords: r.keywords || undefined,
          verificationStatus: (r.verificationStatus as any) || undefined,
          is_active: r.isActive,
        }));
      } catch (error) {
        console.error("[ServiceRepo] PostgreSQL service query failed");
        throw error;
      }
    }
    return servicesList.filter((s) => s.is_active);
  },

  async getPromotions(): Promise<PromotionCampaign[]> {
    const mode = getDataSourceMode();
    if (mode === "postgres") {
      if (typeof prisma.promotionCampaign?.findMany !== "function") throw new Error("PostgreSQL repository is not initialized");
      try {
        const records = await prisma.promotionCampaign.findMany({
          where: { isActive: true },
          orderBy: { id: "asc" },
        });
        return records.map((r) => ({
          id: r.id,
          kicker: r.kicker,
          title: r.title,
          description: r.description,
          ctaLabel: r.ctaLabel,
          href: r.href,
          image_url: r.imageUrl,
          image_alt: r.imageAlt,
          is_active: r.isActive,
        }));
      } catch (error) {
        console.error("[ServiceRepo] PostgreSQL promotion query failed");
        throw error;
      }
    }
    return promotionsList.filter((p) => p.is_active);
  },
};
