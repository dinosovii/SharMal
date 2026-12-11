import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email,
  password: z.string().min(8).max(128),
  agentPhone: z.string().trim().regex(/^\+?[0-9 -]{6,20}$/).optional(),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(128),
});
