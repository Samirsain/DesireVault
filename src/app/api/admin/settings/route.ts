import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSiteSettings, isTelegramUrl } from "@/lib/settings";

const SettingsSchema = z.object({
  brandName: z.string().trim().min(1).max(60),
  bundleName: z.string().trim().min(1).max(80),
  bundlePrice: z.string().trim().max(30),
  bundleTitle: z.string().trim().min(1).max(120),
  bundleDescription: z.string().trim().max(600),
  displayedVideoCount: z.string().trim().min(1).max(20),
  bundleBenefits: z.string().trim().max(1000),
  purchaseButtonText: z.string().trim().min(1).max(60),
  telegramUrl: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || isTelegramUrl(v), "Use a Telegram link like https://t.me/yourchannel"),
  purchaseSectionEnabled: z.boolean(),
  activityPanelEnabled: z.boolean(),
});

const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });

export async function GET() {
  if (!(await isAdminAuthenticated())) return unauthorized();
  return NextResponse.json({ settings: await getSiteSettings() });
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdminAuthenticated())) return unauthorized();
  const parsed = SettingsSchema.partial().safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid settings" }, { status: 400 });
  }
  await getSiteSettings();
  const settings = await prisma.siteSettings.update({ where: { id: "default" }, data: parsed.data });
  return NextResponse.json({ settings });
}
