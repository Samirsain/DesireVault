import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Seeds only the site settings row. Releases are uploaded from the Admin Studio.
async function main() {
  await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      brandName: "DesireVault",
      logoUrl: "/brand/logo-full.png",
      logoMarkUrl: "/brand/logo-mark.png",
      primaryColor: "#9E2248",
      secondaryColor: "#1A1417",
      accentColor: "#C83A65",
      currency: "INR",
    },
  });

  console.log("Seeded DesireVault site settings.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
