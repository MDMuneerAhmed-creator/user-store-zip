import { prisma } from "../db/client.js";
import { getDataSourceMode } from "../config/dataSource.js";
import {
  productCategoriesMap,
  productsList,
  ProductCategory,
  Product,
} from "../data/store.js";

export const productRepository = {
  async getCategories(): Promise<ProductCategory[]> {
    const mode = getDataSourceMode();
    if (mode === "postgres" && prisma && typeof prisma.productCategory?.findMany === "function") {
      try {
        const records = await prisma.productCategory.findMany({
          where: { isActive: true },
          orderBy: { id: "asc" },
        });
        return records.map((r) => ({
          id: r.id,
          name: r.name,
          slug: r.slug,
          is_active: r.isActive,
        }));
      } catch (error) {
        console.error("[ProductRepo] Error fetching product categories from PostgreSQL:", error);
        throw error;
      }
    }
    return Array.from(productCategoriesMap.values()).filter((c) => c.is_active);
  },

  async getProducts(): Promise<Product[]> {
    const mode = getDataSourceMode();
    if (mode === "postgres" && prisma && typeof prisma.product?.findMany === "function") {
      try {
        const records = await prisma.product.findMany({
          where: { isActive: true },
          include: { category: true },
          orderBy: { id: "asc" },
        });
        return records.map((r) => ({
          id: r.id,
          categoryId: r.categoryId,
          category: {
            id: r.category.id,
            name: r.category.name,
            slug: r.category.slug,
            is_active: r.category.isActive,
          },
          name: r.name,
          slug: r.slug,
          description: r.description,
          sku: r.sku,
          price: r.price,
          stock_quantity: r.stockQuantity,
          image_url: r.imageUrl,
          image_alt: r.imageAlt || r.name,
          keywords: r.keywords || undefined,
          is_active: r.isActive,
          created_at: r.createdAt,
        }));
      } catch (error) {
        console.error("[ProductRepo] Error fetching products from PostgreSQL:", error);
        throw error;
      }
    }
    return productsList.filter((p) => p.is_active);
  },
};
