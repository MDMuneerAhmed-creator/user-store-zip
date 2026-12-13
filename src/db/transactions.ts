import { prisma } from "./client.js";
import { Prisma } from "@prisma/client";

const MAX_SERIALIZATION_RETRIES = 3;
const RETRYABLE_CODES = new Set(["P2034", "40001"]);

export async function executeTransaction<T>(
  fn: (tx: Omit<Prisma.TransactionClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$queryRaw">) => Promise<T>,
): Promise<T> {
  if (!prisma || typeof prisma.$transaction !== "function") throw new Error("[Transaction] PostgreSQL transaction API is unavailable in static mode.");
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await prisma.$transaction((tx) => fn(tx), {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 5000,
        timeout: 15000,
      });
    } catch (error) {
      const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
      if (!RETRYABLE_CODES.has(code) || attempt >= MAX_SERIALIZATION_RETRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, 20 * (attempt + 1) + Math.floor(Math.random() * 25)));
    }
  }
}
