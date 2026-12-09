import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureVisitorIdCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const TrackSchema = z.object({
  videoId: z.string().min(1),
  eventType: z.enum([
    "PAGE_VIEW",
    "PREVIEW_PLAY",
    "BUY_NOW_CLICK",
    "CHECKOUT_OPEN",
    "UNLOCK_STREAM",
  ]),
  referrer: z.string().max(400).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = TrackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid event payload" }, { status: 400 });
    }

    const video = await prisma.video.findUnique({
      where: { id: parsed.data.videoId },
      select: { id: true, isEnabled: true },
    });
    if (!video || !video.isEnabled) {
      return NextResponse.json({ error: "Video unavailable" }, { status: 404 });
    }

    const visitorSessionId = await ensureVisitorIdCookie();

    await prisma.analyticsEvent.create({
      data: {
        videoId: video.id,
        eventType: parsed.data.eventType,
        visitorSessionId,
        referrer: parsed.data.referrer || req.headers.get("referer")?.slice(0, 300) || null,
        userAgent: req.headers.get("user-agent")?.slice(0, 300) || null,
      },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to track event" }, { status: 500 });
  }
}

