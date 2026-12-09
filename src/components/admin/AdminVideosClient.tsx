"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Copy, Edit, ExternalLink, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Badge } from "@/components/ui/badge";
import {
  calculateDiscountPercent,
  formatDuration,
  formatPrice,
  qualityLabel,
} from "@/lib/format";

interface VideoAdminItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  quality: string;
  durationSeconds: number;
  originalPricePaise: number;
  discountedPricePaise: number;
  currency: string;
  thumbnailKey: string;
  isAdultRestricted: boolean;
  isEnabled: boolean;
  tags: string[];
  stats: {
    sales: number;
    revenuePaise: number;
    views: number;
    conversionRate: number;
  };
}

export function AdminVideosClient() {
  const [videos, setVideos] = useState<VideoAdminItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VideoAdminItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/admin/videos", { cache: "no-store" });
        if (!res.ok) throw new Error();
        const data = (await res.json()) as { videos: VideoAdminItem[] };
        if (active) setVideos(data.videos);
      } catch {
        if (active) toast.error("Failed to load uploaded videos");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleToggleEnabled(video: VideoAdminItem, checked: boolean) {
    setVideos((prev) => prev.map((v) => (v.id === video.id ? { ...v, isEnabled: checked } : v)));
    try {
      const res = await fetch(`/api/admin/videos/${video.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isEnabled: checked }),
      });
      if (!res.ok) throw new Error();
      toast.success(checked ? "Video enabled & live" : "Video disabled");
    } catch {
      setVideos((prev) =>
        prev.map((v) => (v.id === video.id ? { ...v, isEnabled: !checked } : v))
      );
      toast.error("Unable to update video status");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/videos/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      setVideos((prev) => prev.filter((v) => v.id !== deleteTarget.id));
      toast.success("Video deleted cleanly");
      setDeleteTarget(null);
    } catch {
      toast.error("Failed to delete video");
    } finally {
      setDeleting(false);
    }
  }

  async function copyLink(video: VideoAdminItem) {
    const url = `${window.location.origin}/watch/${video.slug}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(video.id);
    toast.success(`Copied ${url}`);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <VStack gap={6} width="100%">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <VStack gap={1}>
          <Text size="sm" color="accent" weight="bold">
            VIDEO VAULT & LANDING GENERATOR
          </Text>
          <Heading level={1} type="display-2">
            Uploaded Videos
          </Heading>
        </VStack>

        <Button
          as={Link}
          href="/admin/videos/new"
          variant="primary"
          size="md"
          icon={<Plus className="size-4" />}
          label="Upload New Video"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2].map((i) => (
            <div key={i} className="h-56 rounded-2xl bg-black/5 animate-pulse" />
          ))}
        </div>
      ) : videos.length === 0 ? (
        <Card padding={8} elevation="low">
          <VStack gap={3} hAlign="center">
            <Heading level={2} type="display-3">
              Your Video Vault is Empty
            </Heading>
            <Text size="sm" color="secondary" justify="center">
              Upload your first video, thumbnail, and preview clip to automatically publish a unique
              high-converting sales landing page.
            </Text>
            <Button
              as={Link}
              href="/admin/videos/new"
              variant="primary"
              size="lg"
              label="Upload First Video"
            />
          </VStack>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {videos.map((video, idx) => {
            const discount = calculateDiscountPercent(
              video.originalPricePaise,
              video.discountedPricePaise
            );
            const thumbSrc = video.isAdultRestricted
              ? `/api/media/protected/${video.slug}/thumbnail`
              : `/api/media/public/${video.thumbnailKey}`;

            return (
              <motion.div
                key={video.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="bg-white rounded-2xl border border-black/10 overflow-hidden flex flex-col justify-between shadow-sm"
              >
                <div className="grid grid-cols-1 sm:grid-cols-5">
                  <div className="sm:col-span-2 relative aspect-video sm:aspect-auto bg-[#140F12] min-h-40">
                    <Image
                      src={thumbSrc}
                      alt={video.title}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25" />
                    <div className="absolute top-2.5 left-2.5 flex gap-1.5">
                      <Badge className="bg-[var(--brand-primary)] text-white text-[10px]">
                        {qualityLabel(video.quality)}
                      </Badge>
                      {video.isAdultRestricted && (
                        <Badge className="bg-red-700 text-white border-0 text-[10px]">
                          <ShieldAlert className="size-3 mr-1" /> 18+
                        </Badge>
                      )}
                    </div>
                    <span className="absolute bottom-2.5 right-2.5 rounded bg-black/80 px-2 py-0.5 font-mono text-[10px] text-white">
                      {formatDuration(video.durationSeconds)}
                    </span>
                  </div>

                  <div className="sm:col-span-3 p-4 sm:p-5 space-y-3 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-serif text-lg font-semibold text-[#1A1417] line-clamp-2">
                          {video.title}
                        </h2>
                        <Switch
                          label={`Toggle ${video.title}`}
                          isLabelHidden
                          value={video.isEnabled}
                          onChange={(val) => handleToggleEnabled(video, val)}
                        />
                      </div>
                      <p className="text-xs text-[#615459] font-mono truncate">
                        /watch/{video.slug}
                      </p>
                    </div>

                    <div className="flex items-baseline gap-2">
                      <span className="text-lg font-bold text-[#1A1417] tabular-nums">
                        {formatPrice(video.discountedPricePaise, video.currency)}
                      </span>
                      {discount > 0 && (
                        <>
                          <span className="text-xs text-[#8D7F85] line-through tabular-nums">
                            {formatPrice(video.originalPricePaise, video.currency)}
                          </span>
                          <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px]">
                            {discount}% OFF
                          </Badge>
                        </>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#FAF7F5] border border-black/8 px-3 py-2 text-center">
                      <div>
                        <p className="text-[10px] text-[#615459]">Views</p>
                        <p className="text-xs font-semibold text-[#1A1417] tabular-nums">
                          {video.stats.views}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#615459]">Sales</p>
                        <p className="text-xs font-semibold text-emerald-700 tabular-nums">
                          {video.stats.sales}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#615459]">Revenue</p>
                        <p className="text-xs font-semibold text-[#1A1417] tabular-nums">
                          {formatPrice(video.stats.revenuePaise, video.currency)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-black/8 px-4 py-3 bg-[#FAF7F5] flex flex-wrap items-center justify-between gap-2">
                  <HStack gap={2} vAlign="center">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={
                        copiedId === video.id ? (
                          <Check className="size-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="size-3.5" />
                        )
                      }
                      label={copiedId === video.id ? "Copied URL" : "Copy Link"}
                      onClick={() => copyLink(video)}
                    />
                    <Button
                      as={Link}
                      href={`/watch/${video.slug}`}
                      target="_blank"
                      variant="ghost"
                      size="sm"
                      icon={<ExternalLink className="size-3.5" />}
                      label="Landing Page"
                    />
                  </HStack>

                  <HStack gap={2} vAlign="center">
                    <Button
                      as={Link}
                      href={`/admin/videos/${video.id}/edit`}
                      variant="secondary"
                      size="sm"
                      icon={<Edit className="size-3.5" />}
                      label="Edit"
                    />
                    <Button
                      variant="destructive"
                      size="sm"
                      isIconOnly
                      icon={<Trash2 className="size-3.5" />}
                      label={`Delete ${video.title}`}
                      onClick={() => setDeleteTarget(video)}
                    />
                  </HStack>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <Dialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        purpose="required"
      >
        <VStack gap={4}>
          <DialogHeader
            title="Delete Video Release?"
            subtitle="Historical payment accounting records remain preserved."
          />
          <Text size="sm" color="secondary">
            This will remove <strong className="text-[#1A1417]">{deleteTarget?.title}</strong> and
            its media files permanently.
          </Text>
          <HStack gap={2} hAlign="end">
            <Button
              variant="secondary"
              label="Cancel"
              onClick={() => setDeleteTarget(null)}
            />
            <Button
              variant="destructive"
              isLoading={deleting}
              label={deleting ? "Deleting..." : "Delete Video"}
              onClick={confirmDelete}
            />
          </HStack>
        </VStack>
      </Dialog>
    </VStack>
  );
}
