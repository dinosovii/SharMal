import { z } from "zod";

export const listingFilterSchema = z
  .object({
    township: z.string().trim().min(1).optional(),
    ward: z.string().trim().min(1).optional(),

    minRent: z.coerce
      .number()
      .int()
      .nonnegative()
      .optional(),

    maxRent: z.coerce
      .number()
      .int()
      .nonnegative()
      .optional(),

    propertyType: z
      .enum(["ROOM", "APARTMENT", "HOUSE"])
      .optional(),

    status: z
      .enum([
        "AVAILABLE",
        "RENTED",
        "PENDING_CONFIRMATION",
      ])
      .optional(),
  })
  .refine(
    (data) =>
      data.minRent === undefined ||
      data.maxRent === undefined ||
      data.minRent <= data.maxRent,
    {
      message: "minRent cannot exceed maxRent",
    }
  );

export const listingIdSchema = z.coerce
  .number()
  .int()
  .positive();

export type ListingFilters = z.infer<
  typeof listingFilterSchema
>;