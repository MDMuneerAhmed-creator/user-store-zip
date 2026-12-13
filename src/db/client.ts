import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { getDataSourceMode, validateDatabaseUrl } from "../config/dataSource.js";

const { Pool } = pg;
declare global { var prisma: PrismaClient | undefined; }

const mode = getDataSourceMode();
let prisma: PrismaClient;
let pool: InstanceType<typeof Pool> | undefined;

if (mode === "postgres") {
  const connectionString = validateDatabaseUrl();
  pool = new Pool({ connectionString, max: Number(process.env.DB_POOL_MAX) || 10, connectionTimeoutMillis: 5000, idleTimeoutMillis: 30000 });
  prisma = global.prisma ?? new PrismaClient({ adapter: new PrismaPg(pool), log: [] });
  if (process.env.NODE_ENV !== "production") global.prisma = prisma;
} else {
  // Static preview and static tests deliberately have no database client or pool.
  prisma = {} as PrismaClient;
}

export { prisma };
export async function disconnectDatabase(): Promise<void> {
  if (typeof prisma.$disconnect === "function") await prisma.$disconnect();
  if (pool) await pool.end();
}
