import { Router } from "express";
import * as controller from "../controllers/listing.controller";

const router = Router();

router.get("/townships", controller.getTownships);
router.get("/listings", controller.getListings);
router.get("/listings/:id", controller.getListingById);

export default router;