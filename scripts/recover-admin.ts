import "dotenv/config";
import { prisma, disconnectDatabase } from "../src/db/client.js";
import { AdminAuthenticationService } from "../src/auth/adminAuthenticationService.js";
import { ask, askHidden, assertLocalAdminDatabase } from "./admin-cli-input.js";

async function main(): Promise<void> {
  if (!process.stdin.isTTY) throw new Error("Use npm run admin:recover from an authorized interactive local terminal.");
  assertLocalAdminDatabase();
  const email = await ask("Administrator email: ");
  const code = await askHidden("Unused recovery code (input hidden): ");
  const password = await askHidden("New strong password (input hidden): ");
  const confirmation = await askHidden("Confirm password (input hidden): ");
  if (password !== confirmation) throw new Error("Password entries did not match.");
  const ok = await new AdminAuthenticationService(prisma as never).recoverWithCode(email, code, password);
  if (!ok) throw new Error("Recovery could not be completed with those details.");
  process.stdout.write("Recovery completed. Existing sessions were revoked.\n");
}

main().catch((error: unknown) => { process.stderr.write(`${error instanceof Error ? error.message : "Recovery failed."}\n`); process.exitCode = 1; }).finally(disconnectDatabase);
