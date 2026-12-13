import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pkg from "pg";
const { Pool } = pkg;

declare global {
  var prisma: PrismaClient | undefined;
}

let prisma: PrismaClient;

const dataSourceMode = (process.env.DATA_SOURCE || "").trim().toLowerCase();

if (dataSourceMode === "postgres" && process.env.DATABASE_URL) {
  try {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    const adapter = new PrismaPg(pool);
    prisma =
      global.prisma ||
      new PrismaClient({
        adapter,
        log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
      });

    if (process.env.NODE_ENV !== "production") {
      global.prisma = prisma;
    }
  } catch (error) {
    console.warn("[User Store DB] Failed to initialize PrismaClient with driver adapter:", error);
    prisma = {} as PrismaClient;
  }
} else {
  // Static mode or unconfigured DB: provide safe proxy / empty client
  prisma = {} as PrismaClient;
}

export { prisma };
