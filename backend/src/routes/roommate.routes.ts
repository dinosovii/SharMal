import { Request, Response, Router } from "express";
import { z } from "zod";
import prisma from "../config/prisma";
import { getUser } from "../services/auth.service";

const router = Router();

const postSchema = z.object({
  township: z.string().trim().min(1).max(60),
  budget: z.coerce.number().int().positive().max(2147483647),
  gender: z.enum(["ANY", "FEMALE", "MALE"]),
  about: z.string().trim().min(10).max(500),
  headline: z.string().trim().min(1).max(60),
  ownGender: z.enum(["ANY", "FEMALE", "MALE"]),
  occupation: z.string().trim().min(1).max(40),
  interests: z.array(z.string().trim().min(1).max(30)).max(10),
  hobbies: z.array(z.string().trim().min(1).max(30)).max(10),
  phone: z.string().trim().regex(/^\+?[0-9 -]{6,20}$/),
  phoneConsent: z.boolean().default(false),
});

const currentUser = (req: Request) => getUser(req.headers.authorization?.replace(/^Bearer /, "") ?? "");
const signInFirst = (res: Response) => res.status(401).json({ success: false, message: "Sign in first." });

// Profiles require sign-in; phone sharing requires consent.
router.get("/", async (req, res) => {
  const user = await currentUser(req);
  if (!user) return void signInFirst(res);
  const posts = await prisma.roommatePost.findMany({
    include: { user: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  res.status(200).json({
    success: true,
    data: posts.map(({ user: author, userId, phone, ...post }) => ({
      ...post,
      name: author.name,
      phone: userId === user.id || post.phoneConsent ? phone : null,
      mine: userId === user?.id,
    })),
  });
});

// Creates your post, or replaces the one you already have.
router.post("/", async (req, res) => {
  const user = await currentUser(req);
  if (!user) return void signInFirst(res);
  const data = postSchema.parse(req.body);
  await prisma.roommatePost.upsert({
    where: { userId: user.id },
    create: { ...data, userId: user.id },
    update: { ...data, createdAt: new Date() },
  });
  res.status(200).json({ success: true, data: null });
});

// The author can delete their post; an admin can delete any.
router.delete("/:id", async (req, res) => {
  const user = await currentUser(req);
  if (!user) return void signInFirst(res);
  const id = z.coerce.number().int().positive().max(2147483647).parse(req.params.id);
  const { count } = await prisma.roommatePost.deleteMany({
    where: { id, ...(user.role === "ADMIN" ? {} : { userId: user.id }) },
  });
  res.status(count ? 200 : 404).json({ success: count > 0, data: null });
});

export default router;
