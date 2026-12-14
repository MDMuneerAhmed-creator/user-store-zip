import argon2 from "argon2";

export const ARGON2ID_PARAMETERS = Object.freeze({
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
});

const MAX_PASSWORD_BYTES = 1024;

function assertPasswordInput(password: string): void {
  if (typeof password !== "string" || password.length === 0 || Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
    throw new Error("Password input is invalid.");
  }
}

export async function hashPassword(password: string): Promise<string> {
  assertPasswordInput(password);
  return argon2.hash(password, ARGON2ID_PARAMETERS);
}

export async function verifyPassword(encodedHash: string, password: string): Promise<boolean> {
  if (typeof password !== "string" || Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES || !encodedHash.startsWith("$argon2id$")) return false;
  try {
    return await argon2.verify(encodedHash, password);
  } catch {
    return false;
  }
}
