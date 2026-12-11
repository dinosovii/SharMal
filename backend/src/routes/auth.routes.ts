import { Request, Router } from "express";
import { limitSignIn } from "../middlewares/rate-limit.middleware";
import { logEvent } from "../services/event.service";
import * as auth from "../services/auth.service";
import { loginSchema, registerSchema } from "../validators/auth.validator";

const router = Router();

const bearer = (req: Request) => req.headers.authorization?.replace(/^Bearer /, "") ?? "";

router.post("/register", limitSignIn, async (req, res) => {
  const { name, email, password, agentPhone } = registerSchema.parse(req.body);
  const session = await auth.register(name, email, password, agentPhone);
  if (!session) {
    res.status(409).json({ success: false, message: "That email is already registered." });
    return;
  }
  await logEvent("SIGNUP", req, agentPhone ? `${email} (agent, waiting for approval)` : email);
  res.status(201).json({ success: true, data: session });
});

router.post("/login", limitSignIn, async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const session = await auth.login(email, password);
  if (!session) {
    await logEvent("LOGIN_FAILED", req, `Wrong password or unknown account: ${email}`);
    res.status(401).json({ success: false, message: "Wrong email or password." });
    return;
  }
  await logEvent("LOGIN_OK", req, email);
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
