import { NextRequest, NextResponse } from "next/server";
import path from "node:path";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { generateOpaqueToken } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";

const InitUploadSchema = z.object({
  kind: z.enum(["VIDEO", "PREVIEW", "THUMBNAIL", "TEASER", "LOGO"]),
  filename: z.string().min(1).max(255),
  mimeType: z.string().min(1).max(120),
  totalSize: z.number().int().positive().max(1024 * 1024 * 1024 * 4), // 4GB max
  totalChunks: z.number().int().positive().max(2000),
  isAdultRestricted: z.boolean().optional().default(false),
});

const FOLDER_BY_KIND: Record<string, string> = {
  VIDEO: "videos",
  PREVIEW: "previews",
  THUMBNAIL: "thumbnails",
  TEASER: "teasers",
  LOGO: "brand",
};

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const json = await req.json();
    const parsed = InitUploadSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid upload initialization request", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const { kind, filename, mimeType, totalSize, totalChunks } = parsed.data;
    const ext = path.extname(filename).toLowerCase().replace(/[^.a-z0-9]/g, "") || ".bin";
    const folder = FOLDER_BY_KIND[kind] || "misc";
    const storageKey = `${folder}/${Date.now()}-${generateOpaqueToken(8)}${ext}`;

    const session = await prisma.uploadSession.create({
      data: {
        kind,
        filename,
        mimeType,
        totalSize,
        totalChunks,
        storageKey,
        status: "INIT",
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 6),
      },
    });

    return NextResponse.json({
      uploadId: session.id,
      storageKey: session.storageKey,
    });
  } catch (err) {
    console.error("Upload init error:", err);
    return NextResponse.json({ error: "Failed to initialize upload" }, { status: 500 });
  }
}

