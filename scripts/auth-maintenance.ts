import "dotenv/config";
import { prisma, disconnectDatabase } from "../src/db/client.js";
import { runAuthenticationMaintenance } from "../src/auth/authMaintenance.js";

try {
  const result = await prisma.$queryRaw<Array<{ database: string }>>`SELECT current_database() AS database`;
  if (result[0]?.database !== "user_store_test_db") throw new Error("Authentication maintenance command is restricted to user_store_test_db in local development.");
  const counts = await runAuthenticationMaintenance(prisma as never);
  console.log(JSON.stringify({ event: "auth_maintenance.completed", counts }));
} catch (error) {
  void error;
  console.error("Authentication maintenance failed or local database safety check rejected the target.");
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
