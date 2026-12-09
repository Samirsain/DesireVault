import { NextRequest, NextResponse } from "next/server";
import path from "node:path";
import { isAdminAuthenticated } from "@/lib/auth";
import { generateOpaqueToken } from "@/lib/crypto";
import { saveStorageBuffer, StorageScope } from "@/lib/storage";

const ALLOWED_KINDS = new Set(["THUMBNAIL", "TEASER", "PREVIEW", "LOGO"]);

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const kind = String(formData.get("kind") || "THUMBNAIL").toUpperCase();
    const isAdultRestricted = String(formData.get("isAdultRestricted") || "false") === "true";

    if (!(file instanceof File) || !ALLOWED_KINDS.has(kind)) {
      return NextResponse.json({ error: "Invalid file or upload kind" }, { status: 400 });
    }

    if (file.size > 15 * 1024 * 1024) {
      return NextResponse.json({ error: "Use chunked upload for files over 15MB" }, { status: 400 });
    }

    const folderMap: Record<string, string> = {
      THUMBNAIL: "thumbnails",
      TEASER: "teasers",
      PREVIEW: "previews",
      LOGO: "brand",
    };
    const ext = path.extname(file.name).toLowerCase().replace(/[^.a-z0-9]/g, "") || ".bin";
    const key = `${folderMap[kind]}/${Date.now()}-${generateOpaqueToken(8)}${ext}`;
    const scope: StorageScope =
      isAdultRestricted && (kind === "THUMBNAIL" || kind === "PREVIEW") ? "private" : "public";

    const buf = Buffer.from(await file.arrayBuffer());
    await saveStorageBuffer(scope, key, buf, file.type || "application/octet-stream");

    return NextResponse.json({
      ok: true,
      scope,
      storageKey: key,
      mimeType: file.type,
      sizeBytes: buf.length,
      publicUrl: scope === "public" ? `/api/media/public/${key}` : null,
    });
  } catch (err) {
    console.error("Direct upload error:", err);
    return NextResponse.json({ error: "Failed to upload asset" }, { status: 500 });
  }
}

