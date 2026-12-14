import test from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import { SessionService } from "../src/auth/sessionService.js";
import { createOpaqueToken } from "../src/auth/tokens.js";

test("production session auth fails closed when additive session columns are missing", async () => {
  const previousNodeEnv = process.env.NODE_ENV;
  const migrationError = Object.assign(new Error("column sessions.revoked_at does not exist"), {
    code: "P2022",
    meta: { column: "sessions.revoked_at" },
  });
  let transactionCalls = 0;
  let sessionLookupCalls = 0;
  const db = {
    $transaction: async () => { transactionCalls++; throw migrationError; },
    session: { findUnique: async () => { sessionLookupCalls++; throw migrationError; } },
  } as unknown as PrismaClient;

  process.env.NODE_ENV = "production";
  try {
    const sessions = new SessionService(db);
    await assert.rejects(sessions.rotateForUser(321), (error) => error === migrationError);
    await assert.rejects(sessions.resolve(createOpaqueToken()), (error) => error === migrationError);
    assert.equal(transactionCalls, 1, "the local compatibility session creation path is not retried");
    assert.equal(sessionLookupCalls, 1, "the legacy session lookup path is not attempted");
  } finally {
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  }
});
