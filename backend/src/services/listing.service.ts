import { Prisma } from "@prisma/client";
import prisma from "../config/prisma";
import { ListingFilters } from "../validators/listing.validator";
import {
  getLocalDemoListingById,
  getLocalDemoListings,
  getLocalDemoTownships,
  isLocalDemoMode,
} from "./local-demo.service";

const listingInclude = {
  township: true,
  // Never include the image bytes in listing responses.
  photos: { select: { id: true, url: true, publicId: true, listingId: true } },
} as const;

type ListingWithRelations =
  Prisma.ListingGetPayload<{
    include: typeof listingInclude;
  }>;

function toPublicListing(
  listing: ListingWithRelations
) {
  const { contactConsent, ...data } = listing;

  return {
    ...data,
    contactPhone: contactConsent
      ? listing.contactPhone
      : null,
  };
}

export async function getListings(
  filters: ListingFilters,
  pagination?: { skip: number; take: number }
) {
  if (isLocalDemoMode()) {
    const listings = getLocalDemoListings(filters);

    return pagination
      ? listings
          .sort((a, b) => b.id - a.id)
          .slice(pagination.skip, pagination.skip + pagination.take)
      : listings;
  }

  const where: Prisma.ListingWhereInput = {
    deletedAt: null,
  };

  if (process.env.SHOW_SAMPLE_LISTINGS !== "true") {
    where.isSample = false;
  }

  if (filters.township) {
    where.township = {
      name: {
        equals: filters.township,
        mode: "insensitive",
      },
    };
  }

  if (filters.ward) {
    where.ward = {
      equals: filters.ward,
      mode: "insensitive",
    };
  }

  if (filters.propertyType) {
    where.propertyType = filters.propertyType;
  }

  if (filters.status) {
    where.status = filters.status;
  }

  if (
    filters.minRent !== undefined ||
    filters.maxRent !== undefined
  ) {
    where.monthlyRent = {
      gte: filters.minRent,
      lte: filters.maxRent,
    };
  }

  const listings = await prisma.listing.findMany({
    where,
    include: listingInclude,
    orderBy: [
      { createdAt: "desc" },
      { id: "desc" },
    ],
    ...(pagination ?? {}),
  });

  return listings.map(toPublicListing);
}

export async function getListingById(id: number) {
  if (isLocalDemoMode()) return getLocalDemoListingById(id);

  const listing = await prisma.listing.findFirst({
    where: {
      id,
      deletedAt: null,
      ...(process.env.SHOW_SAMPLE_LISTINGS !== "true"
        ? { isSample: false }
        : {}),
    },
    include: listingInclude,
  });

  return listing ? toPublicListing(listing) : null;
}

export async function getTownships() {
  if (isLocalDemoMode()) return getLocalDemoTownships();

  return prisma.township.findMany({
    orderBy: { name: "asc" },
  });
}