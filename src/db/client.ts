import { PrismaClient } from "@prisma/client";

declare global {
  var prisma: PrismaClient | undefined;
}

let prisma: PrismaClient;

try {
  prisma =
    global.prisma ||
    new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
    });

  if (process.env.NODE_ENV !== "production") {
    global.prisma = prisma;
  }
} catch (error) {
  console.warn("[User Store DB] Failed to initialize PrismaClient — database offline or unconfigured:", error);
  prisma = {} as PrismaClient;
}

export { prisma };
