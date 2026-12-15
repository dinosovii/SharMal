import { Router } from "express";
import { z } from "zod";
import prisma from "../config/prisma";

const router = Router();

const reportSchema = z.object({
  listingId: z.coerce.number().int().positive().max(2147483647),
  reason: z.enum(["RENTED", "WRONG_INFO", "SCAM", "OTHER"]),
  detail: z.string().trim().max(500).default(""),
});

// Anyone can report a listing, up to 5 times per 15 minutes from one address.
router.post("/", async (req, res) => {
  const data = reportSchema.parse(req.body);
  const ip = req.ip ?? null;
  const recent = await prisma.report.count({
    where: { ip, createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) } },
  });
  if (recent >= 5) {
    return void res.status(429).json({ success: false, message: "Too many reports. Try again later." });
  }
  if (!(await prisma.listing.findFirst({
    where: { id: data.listingId, deletedAt: null },
    select: { id: true },
  }))) {
    return void res.status(404).json({ success: false, message: "Listing not found." });
  }
  await prisma.report.create({ data: { ...data, ip } });
  res.status(201).json({ success: true, data: null });
});

export default router;
