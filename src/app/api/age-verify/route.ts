import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  ensureVisitorIdCookie,
  getAgeVerificationState,
  setAgeBlockedCookie,
  setAgeVerifiedCookie,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";

const AgeVerifySchema = z.object({
  birthDay: z.number().int().min(1).max(31),
  birthMonth: z.number().int().min(1).max(12),
  birthYear: z.number().int().min(1900).max(new Date().getFullYear()),
  attestationAccepted: z.literal(true),
  videoId: z.string().optional(),
  jurisdictionAck: z.boolean().optional(),
});

function calculateExactAge(year: number, month: number, day: number): number | null {
  const dob = new Date(Date.UTC(year, month - 1, day));
  if (
    dob.getUTCFullYear() !== year ||
    dob.getUTCMonth() !== month - 1 ||
    dob.getUTCDate() !== day
  ) {
    return null; // Invalid calendar date e.g. Feb 30
  }

  const now = new Date();
  if (dob.getTime() > now.getTime()) return null;

  let age = now.getUTCFullYear() - year;
  const monthDiff = now.getUTCMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < day)) {
    age--;
  }
  return age;
}

export async function GET() {
  const state = await getAgeVerificationState();
  return NextResponse.json(state);
}

export async function POST(req: NextRequest) {
  try {
    const existing = await getAgeVerificationState();
    if (existing.blocked) {
      return NextResponse.json(
        {
          verified: false,
          blocked: true,
          error: "Access restricted: This session has been marked as under 18.",
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = AgeVerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid date of birth and confirm legal attestation." },
        { status: 400 }
      );
    }

    const { birthDay, birthMonth, birthYear, videoId, jurisdictionAck } = parsed.data;
    const settings = await getSiteSettings();
    if (settings.ageVerificationMode === "STRICT_DOB_ID_HOOK" && !jurisdictionAck) {
      return NextResponse.json(
        { error: "Jurisdictional adult viewing confirmation is required." },
        { status: 400 }
      );
    }

    const age = calculateExactAge(birthYear, birthMonth, birthDay);
    if (age === null) {
      return NextResponse.json({ error: "Invalid calendar date of birth." }, { status: 400 });
    }

    const visitorId = await ensureVisitorIdCookie();

    if (age < 18) {
      await setAgeBlockedCookie();
      if (videoId) {
        await prisma.analyticsEvent.create({
          data: {
            videoId,
            eventType: "AGE_REJECTED",
            visitorSessionId: visitorId,
          },
        });
      }
      return NextResponse.json(
        {
          verified: false,
          blocked: true,
          error: "Visitors under 18 years of age are not permitted to access this content.",
        },
        { status: 403 }
      );
    }

    await setAgeVerifiedCookie(birthYear, settings.ageVerificationMode);
    if (videoId) {
      await prisma.analyticsEvent.create({
        data: {
          videoId,
          eventType: "AGE_VERIFIED",
          visitorSessionId: visitorId,
        },
      });
    }

    return NextResponse.json({ verified: true, blocked: false });
  } catch {
    return NextResponse.json({ error: "Age verification failed" }, { status: 500 });
  }
}

