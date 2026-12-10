import {
  Request,
  Response,
  NextFunction,
} from "express";

import * as listingService from "../services/listing.service";

import {
  listingFilterSchema,
  listingIdSchema,
} from "../validators/listing.validator";

export async function getListings(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const filters = listingFilterSchema.parse(
      req.query
    );

    const listings =
      await listingService.getListings(filters);

    res.status(200).json({
      success: true,
      count: listings.length,
      data: listings,
    });
  } catch (error) {
    next(error);
  }
}

export async function getListingById(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const id = listingIdSchema.parse(
      req.params.id
    );

    const listing =
      await listingService.getListingById(id);

    if (!listing) {
      res.status(404).json({
        success: false,
        message: "Listing not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: listing,
    });
  } catch (error) {
    next(error);
  }
}

export async function getTownships(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const townships =
      await listingService.getTownships();

    res.status(200).json({
      success: true,
      data: townships,
    });
  } catch (error) {
    next(error);
  }
}