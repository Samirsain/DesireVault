import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { parseTags, slugify } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { deleteStorageKey, moveLocalStorageScope } from "@/lib/storage";

const UpdateVideoSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  slug: z.string().trim().min(2).max(160).optional(),
  eyebrow: z.string().trim().max(120).optional(),
  headline: z.string().trim().max(200).optional().nullable(),
  description: z.string().trim().min(5).max(5000).optional(),
  ctaText: z.string().trim().max(80).optional().nullable(),
  promoBanner: z.string().trim().max(180).optional().nullable(),
  originalPricePaise: z.number().int().min(100).optional(),
  discountedPricePaise: z.number().int().min(100).optional(),
  currency: z.enum(["INR", "USD"]).optional(),
  durationSeconds: z.number().int().min(1).optional(),
  quality: z.enum(["HD", "FULL_HD", "4K"]).optional(),
  category: z.string().trim().min(1).max(80).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(15).optional(),
  thumbnailKey: z.string().trim().min(1).optional(),
  safeTeaserKey: z.string().trim().optional().nullable(),
  previewClipKey: z.string().trim().optional().nullable(),
  previewDurationSec: z.number().int().min(5).max(300).optional(),
  fullVideoKey: z.string().trim().min(1).optional(),
  fullVideoMime: z.string().trim().optional(),
  fullVideoSizeBytes: z.number().int().min(0).optional(),
  isAdultRestricted: z.boolean().optional(),
  contentAdvisory: z.string().trim().max(300).optional().nullable(),
  isEnabled: z.boolean().optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const video = await prisma.video.findUnique({ where: { id } });
  if (!video) {
    return NextResponse.json({ error: "Video not found" }, { status: 404 });
  }
  return NextResponse.json({
    video: { ...video, tags: parseTags(video.tags) },
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  try {
    const existing = await prisma.video.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = UpdateVideoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const origPrice = d.originalPricePaise ?? existing.originalPricePaise;
    const discPrice = d.discountedPricePaise ?? existing.discountedPricePaise;
    if (discPrice > origPrice) {
      return NextResponse.json(
        { error: "Discounted price cannot exceed original price" },
        { status: 400 }
      );
    }

    let nextSlug = existing.slug;
    if (d.slug && slugify(d.slug) !== existing.slug) {
      const candidate = slugify(d.slug);
      const conflict = await prisma.video.findUnique({ where: { slug: candidate } });
      if (conflict && conflict.id !== existing.id) {
        return NextResponse.json({ error: "Slug already in use" }, { status: 409 });
      }
      nextSlug = candidate;
    }

    // If adult-restriction flipped, move thumbnail & preview files between public & private storage
    if (
      typeof d.isAdultRestricted === "boolean" &&
      d.isAdultRestricted !== existing.isAdultRestricted
    ) {
      const fromScope = existing.isAdultRestricted ? "private" : "public";
      const toScope = d.isAdultRestricted ? "private" : "public";
      await moveLocalStorageScope(fromScope, toScope, d.thumbnailKey ?? existing.thumbnailKey);
      await moveLocalStorageScope(fromScope, toScope, d.previewClipKey ?? existing.previewClipKey);
    }

    const updated = await prisma.video.update({
      where: { id },
      data: {
        ...d,
        slug: nextSlug,
        tags: d.tags ? JSON.stringify(d.tags) : undefined,
      },
    });

    return NextResponse.json({
      video: { ...updated, tags: parseTags(updated.tags) },
    });
  } catch (err) {
    console.error("Update video error:", err);
    return NextResponse.json({ error: "Failed to update video" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  const existing = await prisma.video.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Video not found" }, { status: 404 });
  }

  await prisma.video.delete({ where: { id } });

  const mediaScope = existing.isAdultRestricted ? "private" : "public";
  await Promise.all([
    deleteStorageKey("private", existing.fullVideoKey),
    deleteStorageKey(mediaScope, existing.thumbnailKey),
    deleteStorageKey(mediaScope, existing.previewClipKey),
    deleteStorageKey("public", existing.safeTeaserKey),
  ]);

  return NextResponse.json({ ok: true });
}

