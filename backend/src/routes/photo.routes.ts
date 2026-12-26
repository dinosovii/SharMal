import { Router } from "express";
import { z } from "zod";
import prisma from "../config/prisma";

const router = Router();

router.get("/:id", async (req, res) => {
  const id = z.coerce.number().int().positive().max(2147483647).parse(req.params.id);
  const photo = await prisma.photo.findFirst({ where: { id, listing: { deletedAt: null, ...(process.env.SHOW_SAMPLE_LISTINGS !== "true" ? { isSample: false } : {}) } }, select: { data: true } });
  if (!photo?.data) return void res.status(404).json({ success: false, message: "Photo not found." });
  res.set("Cache-Control", "public, max-age=86400, s-maxage=86400");
  res.type("image/jpeg").send(Buffer.from(photo.data));
});

export default router;
