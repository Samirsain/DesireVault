import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { parseTags, slugify } from "@/lib/format";
import { prisma } from "@/lib/prisma";

const CreateVideoSchema = z
  .object({
    title: z.string().trim().min(2).max(160),
    slug: z.string().trim().max(160).optional(),
    eyebrow: z.string().trim().max(120).optional(),
    headline: z.string().trim().max(200).optional().nullable(),
    description: z.string().trim().min(5).max(5000),
    ctaText: z.string().trim().max(80).optional().nullable(),
    promoBanner: z.string().trim().max(180).optional().nullable(),
    originalPricePaise: z.number().int().min(100),
    discountedPricePaise: z.number().int().min(100),
    currency: z.enum(["INR", "USD"]).default("INR"),
    durationSeconds: z.number().int().min(1),
    quality: z.enum(["HD", "FULL_HD", "4K"]).default("FULL_HD"),
    category: z.string().trim().min(1).max(80),
    tags: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
    thumbnailKey: z.string().trim().min(1),
    safeTeaserKey: z.string().trim().optional().nullable(),
    previewClipKey: z.string().trim().optional().nullable(),
    previewDurationSec: z.number().int().min(5).max(300).default(30),
    fullVideoKey: z.string().trim().min(1),
    fullVideoMime: z.string().trim().default("video/mp4"),
    fullVideoSizeBytes: z.number().int().min(0).default(0),
    isAdultRestricted: z.boolean().default(false),
    contentAdvisory: z.string().trim().max(300).optional().nullable(),
    isEnabled: z.boolean().default(true),
  })
  .refine((data) => data.discountedPricePaise <= data.originalPricePaise, {
    message: "Discounted price cannot exceed original price",
    path: ["discountedPricePaise"],
  });

async function makeUniqueSlug(base: string): Promise<string> {
  const root = slugify(base);
  let candidate = root;
  let counter = 2;
  while (await prisma.video.findUnique({ where: { slug: candidate }, select: { id: true } })) {
    candidate = `${root}-${counter++}`;
  }
  return candidate;
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [videos, txAgg, eventAgg] = await Promise.all([
    prisma.video.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.transaction.groupBy({
      by: ["videoId", "status"],
      _count: { id: true },
      _sum: { amountPaise: true },
    }),
    prisma.analyticsEvent.groupBy({
      by: ["videoId", "eventType"],
      _count: { id: true },
    }),
  ]);

  const txMap = new Map<string, { sales: number; failed: number; revenuePaise: number }>();
  for (const row of txAgg) {
    if (!row.videoId) continue;
    const cur = txMap.get(row.videoId) ?? { sales: 0, failed: 0, revenuePaise: 0 };
    if (row.status === "PAID") {
      cur.sales += row._count.id;
      cur.revenuePaise += row._sum.amountPaise ?? 0;
    } else if (row.status === "FAILED") {
      cur.failed += row._count.id;
    }
    txMap.set(row.videoId, cur);
  }

  const evMap = new Map<string, { views: number; previewPlays: number; buyClicks: number }>();
  for (const row of eventAgg) {
    if (!row.videoId) continue;
    const cur = evMap.get(row.videoId) ?? { views: 0, previewPlays: 0, buyClicks: 0 };
    if (row.eventType === "PAGE_VIEW") cur.views += row._count.id;
    if (row.eventType === "PREVIEW_PLAY") cur.previewPlays += row._count.id;
    if (row.eventType === "BUY_NOW_CLICK") cur.buyClicks += row._count.id;
    evMap.set(row.videoId, cur);
  }

  const enriched = videos.map((v) => {
    const tx = txMap.get(v.id) ?? { sales: 0, failed: 0, revenuePaise: 0 };
    const ev = evMap.get(v.id) ?? { views: 0, previewPlays: 0, buyClicks: 0 };
    return {
      ...v,
      tags: parseTags(v.tags),
      stats: {
        ...tx,
        ...ev,
        conversionRate: ev.views > 0 ? Number(((tx.sales / ev.views) * 100).toFixed(2)) : 0,
      },
    };
  });

  return NextResponse.json({ videos: enriched });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = CreateVideoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const slug = await makeUniqueSlug(d.slug || d.title);

    const created = await prisma.video.create({
      data: {
        slug,
        title: d.title,
        eyebrow: d.eyebrow || "EXCLUSIVE PREMIUM CONTENT",
        headline: d.headline || null,
        description: d.description,
        ctaText: d.ctaText || null,
        promoBanner: d.promoBanner || null,
        originalPricePaise: d.originalPricePaise,
        discountedPricePaise: d.discountedPricePaise,
        currency: d.currency,
        durationSeconds: d.durationSeconds,
        quality: d.quality,
        category: d.category,
        tags: JSON.stringify(d.tags),
        thumbnailKey: d.thumbnailKey,
        safeTeaserKey: d.safeTeaserKey || null,
        previewClipKey: d.previewClipKey || null,
        previewDurationSec: d.previewDurationSec,
        fullVideoKey: d.fullVideoKey,
        fullVideoMime: d.fullVideoMime,
        fullVideoSizeBytes: d.fullVideoSizeBytes,
        isAdultRestricted: d.isAdultRestricted,
        contentAdvisory:
          d.contentAdvisory ||
          (d.isAdultRestricted ? "18+ Mature Content · Adults Only" : null),
        isEnabled: d.isEnabled,
      },
    });

    return NextResponse.json(
      {
        video: {
          ...created,
          tags: parseTags(created.tags),
          landingPath: `/watch/${created.slug}`,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create video error:", err);
    return NextResponse.json({ error: "Failed to create video" }, { status: 500 });
  }
}

