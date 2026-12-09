import { prisma } from "@/lib/prisma";

export async function getSiteSettings() {
  const existing = await prisma.siteSettings.findUnique({
    where: { id: "default" },
  });
  if (existing) return existing;

  return prisma.siteSettings.upsert({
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
    },
  });
}

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID &&
      process.env.RAZORPAY_KEY_SECRET &&
      process.env.RAZORPAY_WEBHOOK_SECRET
  );
}

