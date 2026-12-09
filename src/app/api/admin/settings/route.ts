import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSiteSettings, isRazorpayConfigured } from "@/lib/settings";
import { getStorageDriver } from "@/lib/storage";

const UpdateSettingsSchema = z.object({
  brandName: z.string().trim().min(1).max(80).optional(),
  logoUrl: z.string().trim().min(1).max(300).optional(),
  logoMarkUrl: z.string().trim().min(1).max(300).optional(),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  defaultHeadline: z.string().trim().min(2).max(200).optional(),
  defaultDescription: z.string().trim().min(5).max(1500).optional(),
  defaultCtaText: z.string().trim().min(2).max(80).optional(),
  globalPromoBanner: z.string().trim().max(200).optional().nullable(),
  defaultPreviewSeconds: z.number().int().min(5).max(300).optional(),
  socialProofEnabled: z.boolean().optional(),
  socialProofMode: z.enum(["VERIFIED_ONLY", "VERIFIED_OR_DEMO"]).optional(),
  socialProofIntervalSec: z.number().int().min(5).max(120).optional(),
  currency: z.enum(["INR", "USD"]).optional(),
  footerText: z.string().trim().max(300).optional(),
  supportEmail: z.string().trim().email().max(160).optional(),
  termsNote: z.string().trim().max(300).optional(),
  paymentGatewayMode: z.enum(["SANDBOX", "RAZORPAY"]).optional(),
  ageVerificationMode: z.enum(["DOB_ATTESTATION", "STRICT_DOB_ID_HOOK"]).optional(),
});

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const settings = await getSiteSettings();
  return NextResponse.json({
    settings,
    capabilities: {
      razorpayConfigured: isRazorpayConfigured(),
      storageDriver: getStorageDriver(),
      cdnConfigured: Boolean(process.env.CDN_BASE_URL),
    },
  });
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = UpdateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid settings", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    await getSiteSettings();
    const updated = await prisma.siteSettings.update({
      where: { id: "default" },
      data: parsed.data,
    });

    return NextResponse.json({ settings: updated });
  } catch (err) {
    console.error("Update settings error:", err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}

