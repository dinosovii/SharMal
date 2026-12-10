-- CreateEnum
CREATE TYPE "PropertyType" AS ENUM ('ROOM', 'APARTMENT', 'HOUSE');

-- CreateEnum
CREATE TYPE "ListingStatus" AS ENUM ('AVAILABLE', 'RENTED', 'PENDING_CONFIRMATION');

-- CreateEnum
CREATE TYPE "InformationStatus" AS ENUM ('REVIEWED', 'UNCONFIRMED');

-- CreateEnum
CREATE TYPE "CoverageStatus" AS ENUM ('AVAILABLE', 'LIMITED_LISTINGS', 'COMING_SOON');

-- CreateTable
CREATE TABLE "Township" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "coverage" "CoverageStatus" NOT NULL DEFAULT 'COMING_SOON',

    CONSTRAINT "Township_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Listing" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "townshipId" INTEGER NOT NULL,
    "ward" TEXT NOT NULL,
    "address" TEXT,
    "propertyType" "PropertyType" NOT NULL,
    "monthlyRent" INTEGER NOT NULL,
    "deposit" INTEGER,
    "additionalFees" TEXT,
    "bedrooms" INTEGER,
    "facilities" TEXT[],
    "rentalConditions" TEXT,
    "contactPhone" TEXT,
    "contactConsent" BOOLEAN NOT NULL DEFAULT false,
    "googleMapsUrl" TEXT,
    "status" "ListingStatus" NOT NULL DEFAULT 'PENDING_CONFIRMATION',
    "informationStatus" "InformationStatus" NOT NULL DEFAULT 'UNCONFIRMED',
    "lastCheckedAt" TIMESTAMP(3),
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Listing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Photo" (
    "id" SERIAL NOT NULL,
    "url" TEXT NOT NULL,
    "publicId" TEXT,
    "listingId" INTEGER NOT NULL,

    CONSTRAINT "Photo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Township_name_key" ON "Township"("name");

-- CreateIndex
CREATE INDEX "Listing_townshipId_ward_idx" ON "Listing"("townshipId", "ward");

-- CreateIndex
CREATE INDEX "Listing_monthlyRent_idx" ON "Listing"("monthlyRent");

-- CreateIndex
CREATE INDEX "Listing_propertyType_idx" ON "Listing"("propertyType");

-- AddForeignKey
ALTER TABLE "Listing" ADD CONSTRAINT "Listing_townshipId_fkey" FOREIGN KEY ("townshipId") REFERENCES "Township"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;
