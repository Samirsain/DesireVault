"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  Activity,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Film,
  IndianRupee,
  MousePointerClick,
  Play,
  Plus,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Selector } from "@astryxdesign/core/Selector";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Table, pixel, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Badge } from "@/components/ui/badge";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { formatPrice } from "@/lib/format";

interface VideoBreakdownRow extends Record<string, unknown> {
  id: string;
  slug: string;
  title: string;
  category: string;
  quality: string;
  currency: string;
  discountedPricePaise: number;
  isEnabled: boolean;
  isAdultRestricted: boolean;
  visitors: number;
  pageViews: number;
  previewPlays: number;
  buyClicks: number;
  sales: number;
  failed: number;
  revenuePaise: number;
  conversionRate: number;
}

interface TransactionRow extends Record<string, unknown> {
  id: string;
  orderNumber: string;
  videoTitle: string;
  videoSlug: string;
  amountPaise: number;
  currency: string;
  status: string;
  paymentMethod: string;
  provider: string;
  failureReason: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

interface AnalyticsData {
  summary: {
    totalVideosUploaded: number;
    activeVideos: number;
    totalVisitors: number;
    totalPageViews: number;
    totalPreviewPlays: number;
    totalBuyNowClicks: number;
    totalSuccessfulPurchases: number;
    totalFailedTransactions: number;
    totalRevenuePaise: number;
    conversionRate: number;
  };
  charts: {
    daily: { label: string; revenue: number; sales: number }[];
    weekly: { label: string; revenue: number; sales: number }[];
    monthly: { label: string; revenue: number; sales: number }[];
  };
  videoBreakdown: VideoBreakdownRow[];
  recentTransactions: TransactionRow[];
  videosList: { id: string; title: string; slug: string }[];
}

const chartConfig = {
  revenue: { label: "Revenue", color: "#9E2248" },
  sales: { label: "Sales", color: "#C83A65" },
} satisfies ChartConfig;

export function AdminDashboardClient({ currency }: { currency: string }) {
  const [videoId, setVideoId] = useState("all");
  const [range, setRange] = useState("30d");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [chartPeriod, setChartPeriod] = useState<"daily" | "weekly" | "monthly">("daily");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const params = new URLSearchParams({ videoId, range });
        if (range === "custom" && fromDate) params.set("from", fromDate);
        if (range === "custom" && toDate) params.set("to", toDate);

        const res = await fetch(`/api/admin/analytics?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Failed to load analytics");
        const json = (await res.json()) as AnalyticsData;
        if (active) setData(json);
      } catch {
        if (active) toast.error("Unable to load dashboard metrics");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [videoId, range, fromDate, toDate]);

  async function copyLandingUrl(slug: string) {
    const url = `${window.location.origin}/watch/${slug}`;
    await navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    toast.success(`Copied ${url}`);
    setTimeout(() => setCopiedSlug(null), 2000);
  }

  const summary = data?.summary;
  const chartSeries = data?.charts[chartPeriod] ?? [];

  const kpiCards = [
    {
      label: "Total Revenue",
      value: summary ? formatPrice(summary.totalRevenuePaise, currency) : "—",
      sub: `${summary?.totalSuccessfulPurchases ?? 0} verified sales`,
      icon: IndianRupee,
      highlight: true,
    },
    {
      label: "Conversion Rate",
      value: summary ? `${summary.conversionRate}%` : "—",
      sub: `${summary?.totalVisitors ?? 0} unique visitors`,
      icon: TrendingUp,
    },
    {
      label: "Videos Uploaded",
      value: summary ? String(summary.totalVideosUploaded) : "—",
      sub: `${summary?.activeVideos ?? 0} live & selling`,
      icon: Film,
    },
    {
      label: "Landing Visitors",
      value: summary ? String(summary.totalVisitors) : "—",
      sub: `${summary?.totalPageViews ?? 0} total views`,
      icon: Users,
    },
    {
      label: "Preview Plays",
      value: summary ? String(summary.totalPreviewPlays) : "—",
      sub: "Engaged preview viewers",
      icon: Play,
    },
    {
      label: "Buy Now Clicks",
      value: summary ? String(summary.totalBuyNowClicks) : "—",
      sub: "Checkout intent events",
      icon: MousePointerClick,
    },
    {
      label: "Successful Orders",
      value: summary ? String(summary.totalSuccessfulPurchases) : "—",
      sub: "Webhook verified",
      icon: CheckCircle2,
    },
    {
      label: "Failed Transactions",
      value: summary ? String(summary.totalFailedTransactions) : "—",
      sub: "Declined or incomplete",
      icon: XCircle,
    },
  ];

  const videoColumns: TableColumn<VideoBreakdownRow>[] = [
    {
      key: "title",
      header: "Video",
      width: proportional(2, { minWidth: 210 }),
      renderCell: (row) => (
        <VStack gap={1}>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Text size="sm" weight="semibold">
              {row.title}
            </Text>
            {row.isAdultRestricted && (
              <Badge className="bg-[#9E2248] text-white border-0 text-[10px]">18+</Badge>
            )}
            {!row.isEnabled && (
              <Badge variant="outline" className="text-[10px] border-black/15 text-[#615459]">
                Disabled
              </Badge>
            )}
          </HStack>
          <span className="font-mono text-[11px] text-[#615459]">/watch/{row.slug}</span>
        </VStack>
      ),
    },
    {
      key: "visitors",
      header: "Visitors",
      align: "end",
      width: pixel(88),
      renderCell: (row) => <Text hasTabularNumbers>{row.visitors}</Text>,
    },
    {
      key: "previewPlays",
      header: "Previews",
      align: "end",
      width: pixel(90),
      renderCell: (row) => <Text hasTabularNumbers>{row.previewPlays}</Text>,
    },
    {
      key: "buyClicks",
      header: "Buy Clicks",
      align: "end",
      width: pixel(96),
      renderCell: (row) => <Text hasTabularNumbers>{row.buyClicks}</Text>,
    },
    {
      key: "sales",
      header: "Sales",
      align: "end",
      width: pixel(80),
      renderCell: (row) => (
        <span className="font-semibold text-emerald-700 tabular-nums">{row.sales}</span>
      ),
    },
    {
      key: "conversionRate",
      header: "Conv %",
      align: "end",
      width: pixel(84),
      renderCell: (row) => <Text hasTabularNumbers>{row.conversionRate}%</Text>,
    },
    {
      key: "revenuePaise",
      header: "Revenue",
      align: "end",
      width: pixel(115),
      renderCell: (row) => (
        <Text weight="semibold" hasTabularNumbers>
          {formatPrice(row.revenuePaise, row.currency)}
        </Text>
      ),
    },
    {
      key: "actions",
      header: "Link",
      align: "end",
      width: pixel(110),
      renderCell: (row) => (
        <HStack gap={1} hAlign="end" vAlign="center">
          <Button
            variant="ghost"
            size="sm"
            isIconOnly
            icon={
              copiedSlug === row.slug ? (
                <Check className="size-3.5 text-emerald-600" />
              ) : (
                <Copy className="size-3.5" />
              )
            }
            label="Copy landing link"
            onClick={() => copyLandingUrl(row.slug)}
          />
          <Button
            as={Link}
            href={`/watch/${row.slug}`}
            target="_blank"
            variant="ghost"
            size="sm"
            isIconOnly
            icon={<Eye className="size-3.5" />}
            label="Open landing page"
          />
        </HStack>
      ),
    },
  ];

  const txColumns: TableColumn<TransactionRow>[] = [
    {
      key: "orderNumber",
      header: "Order Ref",
      width: proportional(1, { minWidth: 150 }),
      renderCell: (row) => <span className="font-mono text-xs">{row.orderNumber}</span>,
    },
    {
      key: "videoTitle",
      header: "Video",
      width: proportional(1.5, { minWidth: 170 }),
      renderCell: (row) => (
        <Text size="sm" weight="medium">
          {row.videoTitle}
        </Text>
      ),
    },
    {
      key: "paymentMethod",
      header: "Method",
      width: pixel(110),
    },
    {
      key: "provider",
      header: "Gateway",
      width: pixel(105),
      renderCell: (row) => (
        <Text size="sm" color="secondary">
          {row.provider}
        </Text>
      ),
    },
    {
      key: "status",
      header: "Status",
      width: pixel(105),
      renderCell: (row) => (
        <Badge
          variant="outline"
          className={
            row.status === "PAID"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 text-[10px]"
              : row.status === "FAILED"
                ? "border-red-200 bg-red-50 text-red-700 text-[10px]"
                : "border-amber-200 bg-amber-50 text-amber-800 text-[10px]"
          }
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: "amountPaise",
      header: "Amount",
      align: "end",
      width: pixel(105),
      renderCell: (row) => (
        <span className="font-mono text-xs tabular-nums font-semibold">
          {formatPrice(row.amountPaise, row.currency)}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Date",
      align: "end",
      width: proportional(1, { minWidth: 150 }),
      renderCell: (row) => (
        <Text size="sm" color="secondary">
          {new Date(row.createdAt).toLocaleString()}
        </Text>
      ),
    },
  ];

  return (
    <VStack gap={6} width="100%">
      {/* Header + Global Filters */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <VStack gap={1}>
          <Text size="sm" color="accent" weight="bold">
            LIVE REVENUE & CONVERSION INTELLIGENCE
          </Text>
          <Heading level={1} type="display-2">
            Sales Dashboard
          </Heading>
        </VStack>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-56">
            <Selector
              label="Video Filter"
              isLabelHidden
              size="sm"
              value={videoId}
              onChange={(val) => setVideoId(val || "all")}
              options={[
                { value: "all", label: "All Videos" },
                ...(data?.videosList || []).map((v) => ({ value: v.id, label: v.title })),
              ]}
              width="100%"
            />
          </div>

          <div className="w-40">
            <Selector
              label="Date Range"
              isLabelHidden
              size="sm"
              value={range}
              onChange={(val) => setRange(val || "30d")}
              options={[
                { value: "1d", label: "Daily (24h)" },
                { value: "7d", label: "Weekly (7d)" },
                { value: "30d", label: "Monthly (30d)" },
                { value: "90d", label: "Last 90 Days" },
                { value: "all", label: "All Time" },
                { value: "custom", label: "Custom Dates" },
              ]}
              width="100%"
            />
          </div>

          {range === "custom" && (
            <HStack gap={2} vAlign="center">
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-9 w-36 bg-white border-black/15 text-xs"
              />
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-9 w-36 bg-white border-black/15 text-xs"
              />
            </HStack>
          )}

          <Button
            as={Link}
            href="/admin/videos/new"
            variant="primary"
            size="md"
            icon={<Plus className="size-4" />}
            label="Upload Video"
          />
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: i * 0.03 }}
          >
            <Card
              padding={4}
              elevation={card.highlight ? "med" : "low"}
              width="100%"
            >
              <VStack gap={2}>
                <HStack hAlign="between" vAlign="center" width="100%">
                  <Text size="sm" color="secondary" weight="medium">
                    {card.label}
                  </Text>
                  <div className="size-8 rounded-lg bg-[#F9EDF1] border border-[#9E2248]/20 flex items-center justify-center text-[#9E2248]">
                    <card.icon className="size-4" />
                  </div>
                </HStack>
                <div className="text-2xl font-bold tracking-tight text-[#1A1417] tabular-nums">
                  {loading && !data ? "..." : card.value}
                </div>
                <Text size="sm" color="secondary">
                  {card.sub}
                </Text>
              </VStack>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Revenue Chart */}
      <Card padding={5} elevation="low" width="100%">
        <VStack gap={4}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <VStack gap={1}>
              <HStack gap={2} vAlign="center">
                <Activity className="size-4 text-[#9E2248]" />
                <Heading level={2} type="display-3">
                  Revenue Performance
                </Heading>
              </HStack>
              <Text size="sm" color="secondary">
                Server-verified settled revenue grouped by daily, weekly, and monthly periods.
              </Text>
            </VStack>

            <TabList
              value={chartPeriod}
              onChange={(v) => setChartPeriod(v as "daily" | "weekly" | "monthly")}
              size="sm"
            >
              <Tab value="daily" label="Daily" />
              <Tab value="weekly" label="Weekly" />
              <Tab value="monthly" label="Monthly" />
            </TabList>
          </div>

          {chartSeries.length === 0 ? (
            <div className="h-60 flex flex-col items-center justify-center text-center border border-dashed border-black/15 rounded-2xl text-[#615459] text-xs gap-2 bg-[#FAF7F5]">
              <TrendingUp className="size-6 text-[#9E2248]/60" />
              No settled sales in the selected window yet. Complete a checkout on any landing page
              to see live revenue analytics.
            </div>
          ) : (
            <ChartContainer config={chartConfig} className="h-72 w-full">
              <AreaChart data={chartSeries} margin={{ left: 8, right: 8, top: 10 }}>
                <defs>
                  <linearGradient id="dvRevGradLight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#9E2248" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#9E2248" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="rgba(26,20,23,0.08)" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  fontSize={11}
                  stroke="#615459"
                />
                <YAxis tickLine={false} axisLine={false} width={52} fontSize={11} stroke="#615459" />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  dataKey="revenue"
                  type="monotone"
                  stroke="#9E2248"
                  strokeWidth={2.5}
                  fill="url(#dvRevGradLight)"
                />
              </AreaChart>
            </ChartContainer>
          )}
        </VStack>
      </Card>

      <Divider />

      {/* Individual Video Sales Performance */}
      <Card padding={5} elevation="low" width="100%">
        <VStack gap={4}>
          <VStack gap={1}>
            <Heading level={2} type="display-3">
              Individual Video Sales
            </Heading>
            <Text size="sm" color="secondary">
              Direct funnel breakdown and shareable landing page links per uploaded release.
            </Text>
          </VStack>
          <Table<VideoBreakdownRow>
            idKey="id"
            data={data?.videoBreakdown || []}
            columns={videoColumns}
            density="balanced"
            dividers="rows"
            hasHover
            emptyState={
              <Text size="sm" color="secondary">
                No videos uploaded yet.
              </Text>
            }
          />
        </VStack>
      </Card>

      {/* Recent Transactions Log */}
      <Card padding={5} elevation="low" width="100%">
        <VStack gap={4}>
          <VStack gap={1}>
            <Heading level={2} type="display-3">
              Recent Transactions
            </Heading>
            <Text size="sm" color="secondary">
              Server-verified checkout orders (UPI, Cards, Net Banking, Wallets).
            </Text>
          </VStack>
          <Table<TransactionRow>
            idKey="id"
            data={data?.recentTransactions || []}
            columns={txColumns}
            density="balanced"
            dividers="rows"
            hasHover
            emptyState={
              <Text size="sm" color="secondary">
                No transactions recorded for this filter.
              </Text>
            }
          />
        </VStack>
      </Card>
    </VStack>
  );
}
