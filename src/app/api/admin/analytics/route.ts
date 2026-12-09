import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function getStartOfIsoWeek(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 1 - dayNum);
  return d.toISOString().slice(0, 10);
}

export async function GET(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const videoId = sp.get("videoId") || "all";
  const range = sp.get("range") || "30d"; // 1d | 7d | 30d | 90d | all | custom
  const fromParam = sp.get("from");
  const toParam = sp.get("to");

  const now = new Date();
  let startDate: Date | undefined;
  let endDate: Date | undefined;

  if (range === "1d") {
    startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  } else if (range === "7d") {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (range === "30d") {
    startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  } else if (range === "90d") {
    startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  } else if (range === "custom") {
    if (fromParam) startDate = new Date(`${fromParam}T00:00:00.000Z`);
    if (toParam) endDate = new Date(`${toParam}T23:59:59.999Z`);
  }

  const dateFilter =
    startDate || endDate
      ? {
          ...(startDate ? { gte: startDate } : {}),
          ...(endDate ? { lte: endDate } : {}),
        }
      : undefined;

  const videoFilter = videoId !== "all" ? { videoId } : {};

  const [allVideos, transactions, events] = await Promise.all([
    prisma.video.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        slug: true,
        title: true,
        category: true,
        quality: true,
        discountedPricePaise: true,
        currency: true,
        isEnabled: true,
        isAdultRestricted: true,
        createdAt: true,
      },
    }),
    prisma.transaction.findMany({
      where: {
        ...videoFilter,
        ...(dateFilter ? { createdAt: dateFilter } : {}),
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.analyticsEvent.findMany({
      where: {
        ...videoFilter,
        ...(dateFilter ? { createdAt: dateFilter } : {}),
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  // Distinct visitors on PAGE_VIEW
  const visitorSet = new Set<string>();
  let totalPageViews = 0;
  let totalPreviewPlays = 0;
  let totalBuyNowClicks = 0;

  const perVideoStats = new Map<
    string,
    {
      visitors: Set<string>;
      pageViews: number;
      previewPlays: number;
      buyClicks: number;
      sales: number;
      failed: number;
      revenuePaise: number;
    }
  >();

  for (const v of allVideos) {
    perVideoStats.set(v.id, {
      visitors: new Set(),
      pageViews: 0,
      previewPlays: 0,
      buyClicks: 0,
      sales: 0,
      failed: 0,
      revenuePaise: 0,
    });
  }

  for (const ev of events) {
    const stat = ev.videoId ? perVideoStats.get(ev.videoId) : undefined;
    if (ev.eventType === "PAGE_VIEW") {
      totalPageViews++;
      visitorSet.add(ev.visitorSessionId);
      if (stat) {
        stat.pageViews++;
        stat.visitors.add(ev.visitorSessionId);
      }
    } else if (ev.eventType === "PREVIEW_PLAY") {
      totalPreviewPlays++;
      if (stat) stat.previewPlays++;
    } else if (ev.eventType === "BUY_NOW_CLICK") {
      totalBuyNowClicks++;
      if (stat) stat.buyClicks++;
    }
  }

  let totalSuccessfulPurchases = 0;
  let totalFailedTransactions = 0;
  let totalRevenuePaise = 0;

  const dailyBuckets = new Map<string, { label: string; revenue: number; sales: number }>();
  const weeklyBuckets = new Map<string, { label: string; revenue: number; sales: number }>();
  const monthlyBuckets = new Map<string, { label: string; revenue: number; sales: number }>();

  for (const tx of transactions) {
    const stat = tx.videoId ? perVideoStats.get(tx.videoId) : undefined;
    if (tx.status === "PAID") {
      totalSuccessfulPurchases++;
      totalRevenuePaise += tx.amountPaise;
      if (stat) {
        stat.sales++;
        stat.revenuePaise += tx.amountPaise;
      }

      const d = tx.verifiedAt || tx.createdAt;
      const dayKey = d.toISOString().slice(0, 10);
      const weekKey = getStartOfIsoWeek(d);
      const monthKey = d.toISOString().slice(0, 7);
      const majorRev = tx.amountPaise / 100;

      const curDay = dailyBuckets.get(dayKey) ?? { label: dayKey, revenue: 0, sales: 0 };
      curDay.revenue += majorRev;
      curDay.sales += 1;
      dailyBuckets.set(dayKey, curDay);

      const curWeek = weeklyBuckets.get(weekKey) ?? { label: `Wk ${weekKey}`, revenue: 0, sales: 0 };
      curWeek.revenue += majorRev;
      curWeek.sales += 1;
      weeklyBuckets.set(weekKey, curWeek);

      const curMonth = monthlyBuckets.get(monthKey) ?? { label: monthKey, revenue: 0, sales: 0 };
      curMonth.revenue += majorRev;
      curMonth.sales += 1;
      monthlyBuckets.set(monthKey, curMonth);
    } else if (tx.status === "FAILED") {
      totalFailedTransactions++;
      if (stat) stat.failed++;
    }
  }

  const uniqueVisitors = visitorSet.size;
  const conversionBase = uniqueVisitors || totalPageViews;
  const conversionRate =
    conversionBase > 0 ? Number(((totalSuccessfulPurchases / conversionBase) * 100).toFixed(2)) : 0;

  const sortSeries = (map: Map<string, { label: string; revenue: number; sales: number }>) =>
    Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => ({ ...val, revenue: Number(val.revenue.toFixed(2)) }));

  const videoBreakdown = allVideos
    .filter((v) => videoId === "all" || v.id === videoId)
    .map((v) => {
      const s = perVideoStats.get(v.id)!;
      const denom = s.visitors.size || s.pageViews;
      return {
        id: v.id,
        slug: v.slug,
        title: v.title,
        category: v.category,
        quality: v.quality,
        currency: v.currency,
        discountedPricePaise: v.discountedPricePaise,
        isEnabled: v.isEnabled,
        isAdultRestricted: v.isAdultRestricted,
        visitors: s.visitors.size,
        pageViews: s.pageViews,
        previewPlays: s.previewPlays,
        buyClicks: s.buyClicks,
        sales: s.sales,
        failed: s.failed,
        revenuePaise: s.revenuePaise,
        conversionRate: denom > 0 ? Number(((s.sales / denom) * 100).toFixed(2)) : 0,
      };
    });

  const recentTransactions = transactions.slice(0, 25).map((t) => ({
    id: t.id,
    orderNumber: t.orderNumber,
    videoTitle: t.videoTitleSnap,
    videoSlug: t.videoSlugSnap,
    amountPaise: t.amountPaise,
    currency: t.currency,
    status: t.status,
    paymentMethod: t.paymentMethod,
    provider: t.provider,
    failureReason: t.failureReason,
    verifiedAt: t.verifiedAt,
    createdAt: t.createdAt,
  }));

  return NextResponse.json({
    summary: {
      totalVideosUploaded: allVideos.length,
      activeVideos: allVideos.filter((v) => v.isEnabled).length,
      totalVisitors: uniqueVisitors,
      totalPageViews,
      totalPreviewPlays,
      totalBuyNowClicks,
      totalSuccessfulPurchases,
      totalFailedTransactions,
      totalRevenuePaise,
      conversionRate,
    },
    charts: {
      daily: sortSeries(dailyBuckets),
      weekly: sortSeries(weeklyBuckets),
      monthly: sortSeries(monthlyBuckets),
    },
    videoBreakdown,
    recentTransactions,
    videosList: allVideos.map((v) => ({ id: v.id, title: v.title, slug: v.slug })),
  });
}

