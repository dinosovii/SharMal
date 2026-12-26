// Approved agents (and admins) post and manage their own rentals.
import { Request, Response, Router } from "express";
import { z } from "zod";
import prisma from "../config/prisma";
import { getUser } from "../services/auth.service";

const router = Router();
const MAX_LISTINGS = 30;

const optional = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);

const listingSchema = z.object({
  title: z.string().trim().min(3).max(80),
  townshipId: z.coerce.number().int().positive().max(2147483647),
  ward: z.string().trim().min(1).max(60),
  propertyType: z.enum(["ROOM", "APARTMENT", "HOUSE"]),
  monthlyRent: z.coerce.number().int().positive().max(100_000_000),
  deposit: z.coerce.number().int().nonnegative().max(1_000_000_000).nullable().optional(),
  bedrooms: z.coerce.number().int().min(0).max(20).nullable().optional(),
  facilities: z.array(z.string().trim().min(1).max(30)).max(10).default([]),
  description: optional(1000),
  rentalConditions: optional(500),
  nearestBusStop: optional(80),
  contactPhone: z.string().trim().regex(/^\+?[0-9 -]{6,20}$/),
  // JPEG only; the website shrinks each photo before upload.
  photos: z.array(z.string().max(400_000).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/)).min(1).max(4),
});

// Answers the request itself and returns null when the person may not post rentals.
async function poster(req: Request, res: Response) {
  const user = await getUser(req.headers.authorization?.replace(/^Bearer /, "") ?? "");
  if (!user) {
    res.status(401).json({ success: false, message: "Sign in first." });
    return null;
  }
  if (user.agent !== "APPROVED" && user.role !== "ADMIN") {
    res.status(403).json({ success: false, message: "Only approved agents can add rentals." });
    return null;
  }
  return user;
}

const idParam = (req: Request) => z.coerce.number().int().positive().max(2147483647).parse(req.params.id);

router.get("/", async (req, res) => {
  const user = await poster(req, res);
  if (!user) return;
  const listings = await prisma.listing.findMany({
    where: { agentId: user.id, deletedAt: null },
    select: { id: true, title: true, monthlyRent: true, status: true },
    orderBy: { createdAt: "desc" },
  });
  res.status(200).json({ success: true, data: listings });
});

router.post("/", async (req, res) => {
  const user = await poster(req, res);
  if (!user) return;
  const { photos, ...details } = listingSchema.parse(req.body);
  if ((await prisma.listing.count({ where: { agentId: user.id, deletedAt: null } })) >= MAX_LISTINGS) {
    res.status(409).json({ success: false, message: `You can have up to ${MAX_LISTINGS} rentals. Remove one first.` });
    return;
  }
  if (!(await prisma.township.findUnique({ where: { id: details.townshipId } }))) {
    res.status(400).json({ success: false, message: "Choose a township." });
    return;
  }
  const listing = await prisma.$transaction(async (db) => {
    // New rentals show as "Not checked yet" until Shar Mal verifies them.
    const created = await db.listing.create({ data: { ...details, agentId: user.id, contactConsent: true } });
    for (const photo of photos) {
      const data = Buffer.from(photo.slice(photo.indexOf(",") + 1), "base64");
      const { id } = await db.photo.create({ data: { url: "", data, listingId: created.id }, select: { id: true } });
      await db.photo.update({ where: { id }, data: { url: `/api/photos/${id}` }, select: { id: true } });
    }
    return created;
  });
  res.status(201).json({ success: true, data: { id: listing.id } });
});

// Mark a rental as taken, or open it again.
router.post("/:id/rented", async (req, res) => {
  const user = await poster(req, res);
  if (!user) return;
  const { rented } = z.object({ rented: z.boolean() }).parse(req.body);
  const { count } = await prisma.listing.updateMany({
    where: { id: idParam(req), agentId: user.id, deletedAt: null },
    data: { status: rented ? "RENTED" : "PENDING_CONFIRMATION" },
  });
  res.status(count ? 200 : 404).json({ success: count > 0 });
});

router.delete("/:id", async (req, res) => {
  const user = await poster(req, res);
  if (!user) return;
  const id = idParam(req);
  const { count } = await prisma.listing.updateMany({
    where: { id, deletedAt: null, ...(user.role !== "ADMIN" && { agentId: user.id }) },
    data: { deletedAt: new Date() },
  });
  if (!count) return void res.status(404).json({ success: false, message: "Rental not found." });
  res.status(200).json({ success: true });
});

export default router;
