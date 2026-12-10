import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { probeVideoFile, VideoInput } from "@/lib/video-input";
import { parseVideoSource } from "@/lib/video-source";

const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });

export async function GET() {
  if (!(await isAdminAuthenticated())) return unauthorized();
  const videos = await prisma.video.findMany({ orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }] });
  return NextResponse.json({ videos });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) return unauthorized();

  const parsed = VideoInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid video details" }, { status: 400 });
  }
  const data = parsed.data;

  const source = parseVideoSource(data.sourceUrl);
  if (!source.ok) return NextResponse.json({ error: source.error }, { status: 400 });
  const probe = source.type === "MP4" ? await probeVideoFile(data.sourceUrl) : {};
  if (probe.error) return NextResponse.json({ error: probe.error }, { status: 400 });

  const last = await prisma.video.aggregate({ _max: { displayOrder: true } });
  const video = await prisma.video.create({
    data: {
      title: data.title,
      description: data.description || null,
      sourceUrl: data.sourceUrl,
      sourceType: source.type,
      thumbnailUrl: data.thumbnailUrl || null,
      durationSeconds: data.durationSeconds ?? null,
      isActive: data.isActive ?? true,
      displayOrder: (last._max.displayOrder ?? -1) + 1,
    },
  });
  return NextResponse.json({ video, warning: probe.warning }, { status: 201 });
}
