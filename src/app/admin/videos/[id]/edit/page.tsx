import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { VideoForm } from "@/components/admin/VideoForm";

async function EditVideoContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireAdmin();
  const { id } = await params;
  const [settings, video] = await Promise.all([getSiteSettings(), prisma.video.findUnique({ where: { id } })]);
  if (!video) notFound();

  return (
    <AdminShell brandName={settings.brandName}>
      <VideoForm
        initial={{
          id: video.id,
          title: video.title,
          description: video.description,
          sourceUrl: video.sourceUrl,
          thumbnailUrl: video.thumbnailUrl,
          durationSeconds: video.durationSeconds,
          isActive: video.isActive,
        }}
      />
    </AdminShell>
  );
}

export default function EditVideoPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <EditVideoContent params={params} />
    </Suspense>
  );
}
