import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { parseTags } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { VideoForm } from "@/components/admin/VideoForm";

async function EditVideoContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }
  const { id } = await params;

  const [settings, video] = await Promise.all([
    getSiteSettings(),
    prisma.video.findUnique({ where: { id } }),
  ]);

  if (!video) notFound();

  return (
    <AdminShell brandName={settings.brandName} logoUrl={settings.logoUrl}>
      <VideoForm
        mode="edit"
        defaultCurrency={settings.currency}
        defaultPreviewSec={settings.defaultPreviewSeconds}
        initial={{
          ...video,
          tags: parseTags(video.tags),
        }}
      />
    </AdminShell>
  );
}

export default function EditVideoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen p-8 animate-pulse" />}>
      <EditVideoContent params={params} />
    </Suspense>
  );
}

