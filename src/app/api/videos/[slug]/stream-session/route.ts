import { NextRequest, NextResponse } from "next/server";
import { getAgeVerificationState, getVisitorId, verifyVideoAccess } from "@/lib/auth";
import { signVideoStreamToken } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const accessToken = req.nextUrl.searchParams.get("access");

  const video = await prisma.video.findUnique({
    where: { slug },
    select: {
      id: true,
      isEnabled: true,
      isAdultRestricted: true,
      quality: true,
      durationSeconds: true,
    },
  });

  if (!video || !video.isEnabled) {
    return NextResponse.json({ error: "Video not found" }, { status: 404 });
  }

  if (video.isAdultRestricted) {
    const age = await getAgeVerificationState();
    if (!age.verified || age.blocked) {
      return NextResponse.json({ error: "18+ age verification required" }, { status: 403 });
    }
  }

  const tx = await verifyVideoAccess(video.id, accessToken);
  if (!tx) {
    return NextResponse.json({ error: "Purchase verification required" }, { status: 403 });
  }

  const visitorId = (await getVisitorId()) || tx.visitorSessionId || "verified";
  const token = signVideoStreamToken(
    {
      videoId: video.id,
      txId: tx.id,
      visitorId,
    },
    600 // 10-minute signed stream URL
  );

  return NextResponse.json({
    streamUrl: `/api/media/stream?token=${encodeURIComponent(token)}`,
    expiresInSeconds: 600,
    quality: video.quality,
    durationSeconds: video.durationSeconds,
  });
}

