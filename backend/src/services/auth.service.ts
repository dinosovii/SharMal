import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { Prisma, User } from "@prisma/client";
import prisma from "../config/prisma";

const SESSION_DAYS = 30;

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, 64, (error, key) => (error ? reject(error) : resolve(key)))
  );
}

async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

async function verifyPassword(password: string, stored: string) {
  const [salt, key] = stored.split(":");
  if (!key) return false; // accounts with no password, such as demo posts
  const actual = await derive(password, Buffer.from(salt, "hex"));
  return timingSafeEqual(actual, Buffer.from(key, "hex"));
}

// Only a hash of each session token is stored.
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

const toPublicUser = (user: User) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  agent: user.agentPhone ? (user.agentApproved ? "APPROVED" : "PENDING") : null,
});

async function createSession(user: User) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.create({
    data: { tokenHash: hashToken(token), userId: user.id, expiresAt },
  });
  return { token, user: toPublicUser(user) };
}

// Returns null when the email is already registered.
export async function register(name: string, email: string, password: string, agentPhone?: string) {
  try {
    const user = await prisma.user.create({
      data: { name, email, passwordHash: await hashPassword(password), agentPhone },
    });
    return createSession(user);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return null;
    }
    throw error;
  }
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    // Spend the same time as a real check, so response time doesn't reveal accounts.
    await hashPassword(password);
    return null;
  }
  return (await verifyPassword(password, user.passwordHash)) ? createSession(user) : null;
}

// Sign in with an email Google has verified, creating the account if needed.
export async function loginWithGoogle(email: string, name: string) {
  const found = await prisma.user.findUnique({ where: { email } });
  // "google" is not a password hash, so no password can match it.
  if (!found) {
    const user = await prisma.user.create({ data: { name, email, passwordHash: "google" } });
    return { ...(await createSession(user)), created: true };
  }
  if (found.passwordHash !== "google") {
    // Emails aren't verified at sign-up, so someone else may have registered this one.
    // Google proves who owns it: drop the old password and any open sessions.
    await prisma.$transaction([
      prisma.user.update({ where: { id: found.id }, data: { passwordHash: "google" } }),
      prisma.session.deleteMany({ where: { userId: found.id } }),
    ]);
  }
  return { ...(await createSession(found)), created: false };
}

export async function getUser(token: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt < new Date()) return null;
  return toPublicUser(session.user);
}

export async function logout(token: string) {
  await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
}
