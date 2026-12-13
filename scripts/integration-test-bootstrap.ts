import "dotenv/config";
import { validateDatabaseUrl } from "../src/config/dataSource.js";

if (process.env.USER_STORE_INTEGRATION_TEST !== "1" || process.env.DATA_SOURCE !== "postgres") {
  throw new Error("PostgreSQL integration tests require the dedicated npm run test:integration command.");
}
const testUrl = validateDatabaseUrl(process.env.TEST_DATABASE_URL);
const testDb = new URL(testUrl).pathname.replace(/^\//, "");
const developmentDb = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL).pathname.replace(/^\//, "") : "";
if (testDb !== "user_store_test_db" || testDb === developmentDb) {
  throw new Error("Integration test safety guard refused a database other than user_store_test_db.");
}
process.env.DATABASE_URL = testUrl;
