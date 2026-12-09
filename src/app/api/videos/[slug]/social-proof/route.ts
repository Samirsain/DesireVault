import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";

function formatRelativeTime(date: Date): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

const DEMO_FALLBACK_ITEMS = [
  {
    id: "demo-1",
    message: "Someone just unlocked Premium Access!",
    timeAgo: "Demo preview",
    isDemo: true,
  },
  {
    id: "demo-2",
    message: "A customer verified instant access via UPI",
    timeAgo: "Demo preview",
    isDemo: true,
  },
];

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const [settings, video] = await Promise.all([
    getSiteSettings(),
    prisma.video.findUnique({ where: { slug }, select: { id: true, title: true } }),
  ]);

  if (!settings.socialProofEnabled || !video) {
    return NextResponse.json({ enabled: false, items: [], intervalSec: 14 });
  }

  // Query ONLY genuine verified PAID transactions; never expose names/emails/phones/payment details.
  const recentPaid = await prisma.transaction.findMany({
    where: {
      status: "PAID",
      verifiedAt: { not: null },
    },
    orderBy: { verifiedAt: "desc" },
    take: 8,
    select: {
      id: true,
      videoId: true,
      paymentMethod: true,
      verifiedAt: true,
    },
  });

  if (recentPaid.length > 0) {
    const items = recentPaid.map((tx) => ({
      id: tx.id,
      message:
        tx.videoId === video.id
          ? "A customer just unlocked this video"
          : "Someone just purchased Premium Access!",
      timeAgo: tx.verifiedAt ? formatRelativeTime(tx.verifiedAt) : "Recently",
      isDemo: false,
    }));

    return NextResponse.json({
      enabled: true,
      mode: settings.socialProofMode,
      intervalSec: settings.socialProofIntervalSec,
      items,
    });
  }

  // Only emit demo activity if Admin explicitly enabled VERIFIED_OR_DEMO, and always tag isDemo: true
  if (settings.socialProofMode === "VERIFIED_OR_DEMO") {
    return NextResponse.json({
      enabled: true,
      mode: settings.socialProofMode,
      intervalSec: settings.socialProofIntervalSec,
      items: DEMO_FALLBACK_ITEMS,
    });
  }

  return NextResponse.json({
    enabled: true,
    mode: settings.socialProofMode,
    intervalSec: settings.socialProofIntervalSec,
    items: [],
  });
}

