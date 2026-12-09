import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assembleUploadChunks, StorageScope } from "@/lib/storage";

const CompleteSchema = z.object({
  uploadId: z.string().min(1),
  isAdultRestricted: z.boolean().optional().default(false),
});

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const json = await req.json();
    const parsed = CompleteSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const session = await prisma.uploadSession.findUnique({
      where: { id: parsed.data.uploadId },
    });
    if (!session) {
      return NextResponse.json({ error: "Upload session not found" }, { status: 404 });
    }

    // Full videos are ALWAYS private. 18+ thumbnails/previews are ALSO stored privately.
    const mustBePrivate =
      session.kind === "VIDEO" ||
      (parsed.data.isAdultRestricted &&
        (session.kind === "THUMBNAIL" || session.kind === "PREVIEW"));
    const scope: StorageScope = mustBePrivate ? "private" : "public";

    const { sizeBytes } = await assembleUploadChunks(
      session.id,
      session.totalChunks,
      scope,
      session.storageKey,
      session.mimeType
    );

    await prisma.uploadSession.update({
      where: { id: session.id },
      data: { status: "COMPLETED" },
    });

    return NextResponse.json({
      ok: true,
      scope,
      storageKey: session.storageKey,
      mimeType: session.mimeType,
      sizeBytes,
      publicUrl: scope === "public" ? `/api/media/public/${session.storageKey}` : null,
    });
  } catch (err) {
    console.error("Complete upload error:", err);
    return NextResponse.json({ error: "Failed to assemble uploaded file" }, { status: 500 });
  }
}

