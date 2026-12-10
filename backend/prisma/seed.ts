import "dotenv/config";
import {
  PrismaClient,
  PropertyType,
} from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const kamayut = await prisma.township.upsert({
    where: { name: "Kamayut" },
    update: { coverage: "AVAILABLE" },
    create: {
      name: "Kamayut",
      coverage: "AVAILABLE",
    },
  });

  const hlaing = await prisma.township.upsert({
    where: { name: "Hlaing" },
    update: { coverage: "AVAILABLE" },
    create: {
      name: "Hlaing",
      coverage: "AVAILABLE",
    },
  });

  const samples = [
    {
      title: "[DEMO] Student Room",
      townshipId: kamayut.id,
      ward: "Ward 1",
      propertyType: PropertyType.ROOM,
      monthlyRent: 150000,
      deposit: 150000,
      facilities: ["Water", "Electricity"],
    },
    {
      title: "[DEMO] Two Bedroom Apartment",
      townshipId: kamayut.id,
      ward: "Ward 2",
      propertyType: PropertyType.APARTMENT,
      monthlyRent: 350000,
      deposit: 350000,
      facilities: ["Kitchen", "Bathroom"],
    },
    {
      title: "[DEMO] Budget Room",
      townshipId: hlaing.id,
      ward: "Ward 1",
      propertyType: PropertyType.ROOM,
      monthlyRent: 120000,
      deposit: null,
      facilities: ["Water"],
    },
    {
      title: "[DEMO] Family House",
      townshipId: hlaing.id,
      ward: "Ward 3",
      propertyType: PropertyType.HOUSE,
      monthlyRent: 600000,
      deposit: 600000,
      facilities: ["Kitchen", "Parking"],
    },
    {
      title: "[DEMO] Small Apartment",
      townshipId: hlaing.id,
      ward: "Ward 2",
      propertyType: PropertyType.APARTMENT,
      monthlyRent: 250000,
      deposit: 250000,
      facilities: ["Water", "Bathroom"],
    },
  ];

  for (const sample of samples) {
    const existing = await prisma.listing.findFirst({
      where: {
        title: sample.title,
        isSample: true,
      },
    });

    if (!existing) {
      await prisma.listing.create({
        data: {
          ...sample,
          isSample: true,
          status: "PENDING_CONFIRMATION",
          informationStatus: "UNCONFIRMED",
        },
      });
    }
  }

  // Placeholder number on some demo listings, so both contact screens can be tried.
  await prisma.listing.updateMany({
    where: {
      isSample: true,
      title: { in: ["[DEMO] Student Room", "[DEMO] Two Bedroom Apartment", "[DEMO] Small Apartment"] },
    },
    data: { contactPhone: "09 000 000 000", contactConsent: true },
  });

  console.log("Five demo listings seeded.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });