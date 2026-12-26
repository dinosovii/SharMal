import { Router } from "express";
import { z } from "zod";
import prisma from "../config/prisma";
import { limitByAddress } from "../middlewares/rate-limit.middleware";
const router = Router();
const schema = z.object({
  requestId: z.string().uuid(), name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(20).refine(value => !value || /^[+0-9 ()-]{6,20}$/.test(value)).default(""),
  subject: z.string().trim().min(3).max(120), message: z.string().trim().min(10).max(2000),
});
router.use((req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
router.post("/", limitByAddress, async (req, res) => {
  const data = schema.parse(req.body);
  // Retries with the same ID return the original receipt, without creating duplicates.
  const ticket = await prisma.supportTicket.upsert({ where: { requestId: data.requestId }, create: data, update: {}, select: { id: true } });
  res.status(201).json({ success: true, data: ticket });
});
export default router;
