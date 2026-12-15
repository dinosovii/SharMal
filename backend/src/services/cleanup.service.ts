import prisma from "../config/prisma";

export async function cleanupExpiredRecords(now = new Date()) {
  const [sessions, rateLimits] = await prisma.$transaction([
    prisma.session.deleteMany({
      where: {
        expiresAt: { lt: now },
      },
    }),
    prisma.rateLimit.deleteMany({
      where: {
        resetAt: { lt: now },
      },
    }),
  ]);

  return {
    sessions: sessions.count,
    rateLimits: rateLimits.count,
  };
}