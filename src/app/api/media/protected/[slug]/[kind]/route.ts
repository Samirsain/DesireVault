import { NextRequest, NextResponse } from "next/server";
import { getAgeVerificationState, isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  createPresignedS3GetUrl,
  getStorageDriver,
  inferMimeFromExt,
  streamLocalRangeResponse,
} from "@/lib/storage";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string; kind: string }> }
) {
  const { slug, kind } = await params;
  if (kind !== "thumbnail" && kind !== "preview") {
    return NextResponse.json({ error: "Invalid media kind" }, { status: 400 });
  }

  const video = await prisma.video.findUnique({ where: { slug } });
  if (!video) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const isAdmin = await isAdminAuthenticated();
  if (!video.isEnabled && !isAdmin) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (video.isAdultRestricted && !isAdmin) {
    const age = await getAgeVerificationState();
    if (!age.verified || age.blocked) {
      return NextResponse.json({ error: "18+ age verification required" }, { status: 403 });
    }
  }

  const key = kind === "thumbnail" ? video.thumbnailKey : video.previewClipKey;
  if (!key) {
    return NextResponse.json({ error: "Media unavailable" }, { status: 404 });
  }

  const scope = video.isAdultRestricted ? "private" : "public";

  try {
    if (getStorageDriver() === "s3") {
      const signed = createPresignedS3GetUrl(`${scope}/${key}`, 300);
      return NextResponse.redirect(signed, 302);
    }

    return await streamLocalRangeResponse({
      scope,
      key,
      rangeHeader: req.headers.get("range"),
      contentType: inferMimeFromExt(key),
      cacheControl: video.isAdultRestricted
        ? "private, no-store"
        : "public, max-age=86400",
    });
  } catch {
    return NextResponse.json({ error: "Media file missing" }, { status: 404 });
  }
}

