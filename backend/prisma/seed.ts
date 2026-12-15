import "dotenv/config";
import {
  PrismaClient,
  PropertyType,
} from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const databaseUrl = new URL(process.env.DATABASE_URL ?? "");

  if (!["localhost", "127.0.0.1"].includes(databaseUrl.hostname)) {
    throw new Error("Demo seeding is allowed only on the local database.");
  }

  const kamayut = await prisma.township.upsert({
    where: { name: "Kamayut" },
    update: {},
    create: {
      name: "Kamayut",
      coverage: "AVAILABLE",
    },
  });

  const hlaing = await prisma.township.upsert({
    where: { name: "Hlaing" },
    update: {},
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

  // Two demo listings show the accepted state.
  await prisma.listing.updateMany({
    where: { isSample: true, title: { in: ["[DEMO] Student Room", "[DEMO] Small Apartment"] } },
    data: { status: "AVAILABLE", informationStatus: "REVIEWED", lastCheckedAt: new Date("2026-12-11") },
  });

  // Demo roommate posts. The accounts can't be signed in to, and the phone is a placeholder.
  const roommates = [
    { key: 1, name: "Ko Tun Ko", headline: "Quiet student near Hledan", occupation: "Student", township: "Kamayut", budget: 100000,
      interests: ["Quiet home", "Tidy", "Non-smoker"], hobbies: ["Reading", "Cooking"] },
    { key: 2, name: "Ko Kyaw", headline: "Office worker, home in the evenings", occupation: "Office worker", township: "Hlaing", budget: 150000,
      interests: ["Early riser", "Tidy"], hobbies: ["Sports", "Movies"] },
    { key: 3, name: "Ko Kered", headline: "Easygoing and works in IT", occupation: "IT", township: "Hlaing", budget: 130000,
      interests: ["Night owl", "Likes guests"], hobbies: ["Gaming", "Music"] },
  ];

  for (const { key, name, ...post } of roommates) {
    const email = `demo-roommate-${key}@sharmal.invalid`;
    const user = await prisma.user.upsert({
      where: { email },
      update: { name },
      create: { name, email, passwordHash: "disabled" },
    });
    await prisma.roommatePost.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        ...post,
        userId: user.id,
        ownGender: "MALE",
        gender: "MALE",
        about: "[DEMO] Looking to share a place from next month.",
        phone: "09 000 000 000",
      },
    });
  }

  // Demo agents, so the trusted agents section has something to show. No sign-in, placeholder phone.
  for (const [i, name] of ["Ko Aung (Demo)", "Ma Thandar (Demo)", "Ko Min Thu (Demo)"].entries()) {
    const email = `demo-agent-${i + 1}@sharmal.invalid`;
    const details = {
      agentArea: ["Kamayut", "Hlaing", "Kamayut and Hlaing"][i],
      agentAbout: [
        "[DEMO] Helps students find rooms close to campus.",
        "[DEMO] Works with families looking for apartments.",
        "[DEMO] Knows budget rentals near the main bus lines.",
      ][i],
    };
    await prisma.user.upsert({
      where: { email },
      update: { name, ...details }, // leaves approval alone, so an admin can remove them
      create: { name, email, ...details, passwordHash: "disabled", agentPhone: "09 000 000 000", agentApproved: true },
    });
  }

  // Sample photos for the demo listings. The files and their credits live in the frontend.
  const photos = {
    "[DEMO] Student Room": "/demo/room-bedroom.jpg",
    "[DEMO] Two Bedroom Apartment": "/demo/room-condo.jpg",
    "[DEMO] Budget Room": "/demo/room-hall.jpg",
    "[DEMO] Family House": "/demo/room-living.jpg",
    "[DEMO] Small Apartment": "/demo/room-compact.jpg",
  };
  // Swap out the earlier exterior shots for the room photos.
  for (const [from, to] of [["student-room", "room-bedroom"], ["small-apartment", "room-compact"], ["two-bedroom", "room-condo"], ["budget-room", "room-hall"], ["family-house", "room-living"]]) {
    await prisma.photo.updateMany({
      where: {
        url: `/demo/${from}.jpg`,
        listing: { isSample: true },
      },
      data: { url: `/demo/${to}.jpg` },
    });
  }
  for (const [title, url] of Object.entries(photos)) {
    const listing = await prisma.listing.findFirst({ where: { title, isSample: true }, include: { photos: true } });
    if (listing && !listing.photos.length) {
      await prisma.photo.create({ data: { url, listingId: listing.id } });
    }
  }

  // Real bus stops (names from OpenStreetMap), assigned to the demo listings as examples.
  const busStops = {
    "[DEMO] Student Room": "Hledan (လှည်းတန်း)",
    "[DEMO] Two Bedroom Apartment": "San Yeik Nyein (စံရိပ်ငြိမ်)",
    "[DEMO] Budget Room": "Than Lan (သံလမ်း)",
    "[DEMO] Family House": "Oak Kyin (အုတ်ကျင်း)",
    "[DEMO] Small Apartment": "Thiri Myaing (သီရိမြိုင်)",
  };
  for (const [title, nearestBusStop] of Object.entries(busStops)) {
    await prisma.listing.updateMany({ where: { title, isSample: true }, data: { nearestBusStop } });
  }

  console.log("Demo listings, roommate posts and agents seeded.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });