import "dotenv/config";
import prisma from "../src/config/prisma";
import { cleanupExpiredRecords } from "../src/services/cleanup.service";

async function cleanup() {
  const result = await cleanupExpiredRecords();

  console.log(`Expired sessions deleted: ${result.sessions}`);
  console.log(`Expired rate limits deleted: ${result.rateLimits}`);
}

cleanup()
  .catch((error) => {
    console.error("Cleanup failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });