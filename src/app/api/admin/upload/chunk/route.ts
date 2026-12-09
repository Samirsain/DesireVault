import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { writeUploadChunk } from "@/lib/storage";

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const uploadId = String(formData.get("uploadId") || "");
    const chunkIndex = Number.parseInt(String(formData.get("chunkIndex") || "-1"), 10);
    const file = formData.get("chunk");

    if (!uploadId || Number.isNaN(chunkIndex) || chunkIndex < 0 || !(file instanceof Blob)) {
      return NextResponse.json({ error: "Invalid chunk payload" }, { status: 400 });
    }

    const session = await prisma.uploadSession.findUnique({ where: { id: uploadId } });
    if (!session || session.status === "COMPLETED" || session.expiresAt < new Date()) {
      return NextResponse.json({ error: "Upload session invalid or expired" }, { status: 404 });
    }

    if (chunkIndex >= session.totalChunks) {
      return NextResponse.json({ error: "Chunk index out of bounds" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    await writeUploadChunk(session.id, chunkIndex, buffer);

    await prisma.uploadSession.update({
      where: { id: session.id },
      data: {
        status: "UPLOADING",
        receivedChunks: { increment: 1 },
      },
    });

    return NextResponse.json({ ok: true, chunkIndex });
  } catch (err) {
    console.error("Chunk upload error:", err);
    return NextResponse.json({ error: "Failed to save chunk" }, { status: 500 });
  }
}

