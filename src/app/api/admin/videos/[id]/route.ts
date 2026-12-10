import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { probeVideoFile, VideoPatch } from "@/lib/video-input";
import { parseVideoSource } from "@/lib/video-source";

const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) return unauthorized();
  const { id } = await params;

  const parsed = VideoPatch.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid video details" }, { status: 400 });
  }
  const { isFeatured, homeSlot, sourceUrl, thumbnailUrl, description, ...rest } = parsed.data;

  const existing = await prisma.video.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Video not found" }, { status: 404 });

  let sourceType: string | undefined;
  let warning: string | undefined;
  if (sourceUrl !== undefined && sourceUrl !== existing.sourceUrl) {
    const source = parseVideoSource(sourceUrl);
    if (!source.ok) return NextResponse.json({ error: source.error }, { status: 400 });
    sourceType = source.type;
    if (source.type === "MP4") {
      const probe = await probeVideoFile(sourceUrl);
      if (probe.error) return NextResponse.json({ error: probe.error }, { status: 400 });
      warning = probe.warning;
    }
  }

  const video = await prisma.$transaction(async (tx) => {
    // Only one featured video, and each homepage card slot belongs to one video.
    if (isFeatured) await tx.video.updateMany({ where: { isFeatured: true, NOT: { id } }, data: { isFeatured: false } });
    if (typeof homeSlot === "number") {
      await tx.video.updateMany({ where: { homeSlot, NOT: { id } }, data: { homeSlot: null } });
    }
    return tx.video.update({
      where: { id },
      data: {
        ...rest,
        ...(sourceUrl !== undefined && { sourceUrl }),
        ...(sourceType && { sourceType }),
        ...(thumbnailUrl !== undefined && { thumbnailUrl: thumbnailUrl || null }),
        ...(description !== undefined && { description: description || null }),
        ...(isFeatured !== undefined && { isFeatured }),
        ...(homeSlot !== undefined && { homeSlot }),
      },
    });
  });

  return NextResponse.json({ video, warning });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) return unauthorized();
  const { id } = await params;
  await prisma.video.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
