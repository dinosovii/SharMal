import assert from "node:assert/strict";
import test from "node:test";
import prisma from "../src/config/prisma";
import { cleanupExpiredRecords } from "../src/services/cleanup.service";

test("cleanup targets only expired sessions and rate limits", async () => {
  const now = new Date("2026-12-15T00:00:00Z");

  const originalSessionDelete = prisma.session.deleteMany;
  const originalRateLimitDelete = prisma.rateLimit.deleteMany;
  const originalTransaction = prisma.$transaction;

  try {
    prisma.session.deleteMany = ((args: unknown) => {
      assert.deepEqual(args, {
        where: { expiresAt: { lt: now } },
      });

      return Promise.resolve({ count: 1 });
    }) as typeof prisma.session.deleteMany;

    prisma.rateLimit.deleteMany = ((args: unknown) => {
      assert.deepEqual(args, {
        where: { resetAt: { lt: now } },
      });

      return Promise.resolve({ count: 1 });
    }) as typeof prisma.rateLimit.deleteMany;

    prisma.$transaction = ((
      operations: Promise<unknown>[]
    ) => Promise.all(operations)) as typeof prisma.$transaction;

    const result = await cleanupExpiredRecords(now);

    assert.deepEqual(result, {
      sessions: 1,
      rateLimits: 1,
    });
  } finally {
    prisma.session.deleteMany = originalSessionDelete;
    prisma.rateLimit.deleteMany = originalRateLimitDelete;
    prisma.$transaction = originalTransaction;
  }
});