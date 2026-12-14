const COMPROMISED_PASSWORDS = new Set([
  "123456789012345", "password1234567", "password12345678", "qwerty123456789",
  "letmein1234567", "welcome1234567", "iloveyou123456", "admin123456789",
]);

export function passwordPolicyError(password: string): string | undefined {
  if (Array.from(password).length < 15) return "Use at least 15 characters.";
  if (Buffer.byteLength(password, "utf8") > 1024) return "Password is too long.";
  if (COMPROMISED_PASSWORDS.has(password.normalize("NFKC").toLowerCase())) {
    return "Choose a password that is not commonly compromised.";
  }
  return undefined;
}
