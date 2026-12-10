import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminVideosClient } from "@/components/admin/AdminVideosClient";

async function VideosContent() {
  await connection();
  await requireAdmin();
  const [settings, videos] = await Promise.all([
    getSiteSettings(),
    prisma.video.findMany({ orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }] }),
  ]);
  return (
    <AdminShell brandName={settings.brandName}>
      <AdminVideosClient
        initial={videos.map((v) => ({
          id: v.id,
          title: v.title,
          sourceUrl: v.sourceUrl,
          sourceType: v.sourceType,
          thumbnailUrl: v.thumbnailUrl,
          durationSeconds: v.durationSeconds,
          isActive: v.isActive,
          isFeatured: v.isFeatured,
          homeSlot: v.homeSlot,
          displayOrder: v.displayOrder,
        }))}
      />
    </AdminShell>
  );
}

export default function AdminVideosPage() {
  return (
    <Suspense fallback={null}>
      <VideosContent />
    </Suspense>
  );
}
