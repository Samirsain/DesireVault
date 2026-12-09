import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createPresignedS3GetUrl,
  getStorageDriver,
  inferMimeFromExt,
  sanitizeStorageKey,
  streamLocalRangeResponse,
} from "@/lib/storage";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
) {
  try {
    const { key } = await params;
    const joined = sanitizeStorageKey(key.join("/"));

    // Never serve private full videos via public route
    if (joined.startsWith("videos/")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Defense in depth: ensure no restricted 18+ video's thumbnail or preview is served publicly
    const restrictedMatch = await prisma.video.findFirst({
      where: {
        isAdultRestricted: true,
        OR: [{ thumbnailKey: joined }, { previewClipKey: joined }],
      },
      select: { id: true },
    });

    if (restrictedMatch) {
      return NextResponse.json(
        { error: "Restricted media cannot be accessed publicly" },
        { status: 403 }
      );
    }

    if (getStorageDriver() === "s3") {
      const signed = createPresignedS3GetUrl(`public/${joined}`, 3600);
      return NextResponse.redirect(signed, 302);
    }

    const mime = inferMimeFromExt(joined);
    return await streamLocalRangeResponse({
      scope: "public",
      key: joined,
      rangeHeader: req.headers.get("range"),
      contentType: mime,
      cacheControl: "public, max-age=31536000, immutable",
    });
  } catch {
    return NextResponse.json({ error: "Asset not found" }, { status: 404 });
  }
}

