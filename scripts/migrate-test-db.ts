import "dotenv/config";
import { spawnSync } from "node:child_process";
import { validateDatabaseUrl } from "../src/config/dataSource.js";

const testUrl = validateDatabaseUrl(process.env.TEST_DATABASE_URL);
if (new URL(testUrl).pathname.replace(/^\//, "") !== "user_store_test_db") throw new Error("Test migration safety guard refused database target");
if (process.env.DATABASE_URL && new URL(process.env.DATABASE_URL).pathname === new URL(testUrl).pathname) throw new Error("Test migration target cannot be the development database");
const result = spawnSync("npm", ["run", "db:migrate:deploy"], { stdio: "inherit", env: { ...process.env, DATA_SOURCE: "postgres", DATABASE_URL: testUrl } });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
