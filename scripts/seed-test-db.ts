import "dotenv/config";
import { validateDatabaseUrl } from "../src/config/dataSource.js";

const testUrl = validateDatabaseUrl(process.env.TEST_DATABASE_URL);
if (new URL(testUrl).pathname.replace(/^\//, "") !== "user_store_test_db") throw new Error("Test seed safety guard refused database target");
if (process.env.DATABASE_URL && new URL(process.env.DATABASE_URL).pathname === new URL(testUrl).pathname) throw new Error("Test seed target cannot be the development database");
process.env.DATA_SOURCE = "postgres";
process.env.DATABASE_URL = testUrl;
const { seedCatalogue } = await import("../prisma/seed.js");
try { await seedCatalogue(); }
finally { const { disconnectDatabase } = await import("../src/db/client.js"); await disconnectDatabase(); }
