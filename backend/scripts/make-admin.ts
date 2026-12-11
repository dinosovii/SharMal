// Gives an existing account admin access: npm run make-admin -- someone@example.com
import "dotenv/config";
import prisma from "../src/config/prisma";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error("Usage: npm run make-admin -- <email>");
  const { count } = await prisma.user.updateMany({ where: { email }, data: { role: "ADMIN" } });
  console.log(count ? `${email} is now an admin.` : `No account found for ${email}. Sign up on the site first.`);
}

main().finally(() => prisma.$disconnect());
