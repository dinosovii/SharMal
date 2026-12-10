import { NextFunction, Request, Response, Router } from "express";
import * as auth from "../services/auth.service";
import { loginSchema, registerSchema } from "../validators/auth.validator";

const router = Router();

// Simple in-memory limit against password guessing: 20 attempts per 15 minutes per address.
const attempts = new Map<string, { count: number; resetAt: number }>();

function limit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip ?? "unknown";
  const now = Date.now();
  let entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    entry = { count: 0, resetAt: now + 15 * 60 * 1000 };
    attempts.set(key, entry);
  }
  if (++entry.count > 20) {
    res.status(429).json({ success: false, message: "Too many attempts. Try again later." });
    return;
  }
  next();
}

const bearer = (req: Request) => req.headers.authorization?.replace(/^Bearer /, "") ?? "";

router.post("/register", limit, async (req, res) => {
  const { name, email, password } = registerSchema.parse(req.body);
  const session = await auth.register(name, email, password);
  if (!session) {
    res.status(409).json({ success: false, message: "That email is already registered." });
    return;
  }
  res.status(201).json({ success: true, data: session });
});

router.post("/login", limit, async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const session = await auth.login(email, password);
  if (!session) {
    res.status(401).json({ success: false, message: "Wrong email or password." });
    return;
  }
  res.status(200).json({ success: true, data: session });
});

router.get("/me", async (req, res) => {
  const user = await auth.getUser(bearer(req));
  if (!user) {
    res.status(401).json({ success: false, message: "Not signed in." });
    return;
  }
  res.status(200).json({ success: true, data: user });
});

router.post("/logout", async (req, res) => {
  await auth.logout(bearer(req));
  res.status(200).json({ success: true });
});

export default router;
