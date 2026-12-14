import "dotenv/config";
import QRCode from "qrcode";
import { prisma, disconnectDatabase } from "../src/db/client.js";
import { AdminAuthenticationService } from "../src/auth/adminAuthenticationService.js";
import { createTotp, createTotpSecret } from "../src/auth/adminMfa.js";
import { ask, askHidden, assertLocalAdminDatabase } from "./admin-cli-input.js";

async function main(): Promise<void> {
  if (!process.stdin.isTTY) throw new Error("Use npm run admin:provision from an authorized interactive local terminal.");
  assertLocalAdminDatabase();
  const email = await ask("Administrator email: ");
  const fullName = await ask("Administrator name: ");
  const role = (await ask("Role (SUPER_ADMIN for first account; ADMIN after initial setup): ")).toUpperCase();
  if (role !== "ADMIN" && role !== "SUPER_ADMIN") throw new Error("Role must be ADMIN or SUPER_ADMIN.");
  const password = await askHidden("Strong password (input hidden): ");
  const confirmation = await askHidden("Confirm password (input hidden): ");
  if (password !== confirmation) throw new Error("Password entries did not match.");
  const secret = createTotpSecret();
  const otpUri = createTotp(secret, email).toString();
  stdout(`\nScan this QR with an authenticator app:\n${await QRCode.toString(otpUri, { type: "terminal", small: true })}\nManual setup key: ${secret}\n`);
  const code = await ask("Enter the current six-digit code: ");
  const result = await new AdminAuthenticationService(prisma as never).provision({ email, fullName, password, role, totpSecret: secret, totpCode: code });
  stdout(`\nAdministrator provisioned (user id ${result.userId}). Save these one-time recovery codes in an approved secure vault now:\n${result.recoveryCodes.join("\n")}\n`);
}

function stdout(text: string): void { process.stdout.write(text); }

main().catch((error: unknown) => { process.stderr.write(`${error instanceof Error ? error.message : "Provisioning failed."}\n`); process.exitCode = 1; }).finally(disconnectDatabase);
