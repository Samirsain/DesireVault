import { NextRequest, NextResponse } from "next/server";
import { verifyVideoStreamToken } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import {
  createPresignedS3GetUrl,
  getStorageDriver,
  streamLocalRangeResponse,
} from "@/lib/storage";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const payload = verifyVideoStreamToken(token);

  if (!payload) {
    return NextResponse.json(
      { error: "Stream signature invalid or expired" },
      { status: 401 }
    );
  }

  const tx = await prisma.transaction.findUnique({
    where: { id: payload.txId },
    include: { video: true },
  });

  if (
    !tx ||
    tx.status !== "PAID" ||
    tx.videoId !== payload.videoId ||
    !tx.video ||
    (tx.accessExpiresAt && tx.accessExpiresAt < new Date())
  ) {
    return NextResponse.json({ error: "Unauthorized video access" }, { status: 403 });
  }

  try {
    if (getStorageDriver() === "s3") {
      const presigned = createPresignedS3GetUrl(`private/${tx.video.fullVideoKey}`, 180);
      return NextResponse.redirect(presigned, 302);
    }

    return await streamLocalRangeResponse({
      scope: "private",
      key: tx.video.fullVideoKey,
      rangeHeader: req.headers.get("range"),
      contentType: tx.video.fullVideoMime || "video/mp4",
      cacheControl: "private, no-store, no-cache, must-revalidate",
    });
  } catch {
    return NextResponse.json({ error: "Video stream unavailable" }, { status: 404 });
  }
}

