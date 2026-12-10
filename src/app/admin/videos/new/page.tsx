import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { VideoForm } from "@/components/admin/VideoForm";

async function NewVideoContent() {
  await connection();
  await requireAdmin();
  const settings = await getSiteSettings();
  return (
    <AdminShell brandName={settings.brandName}>
      <VideoForm />
    </AdminShell>
  );
}

export default function NewVideoPage() {
  return (
    <Suspense fallback={null}>
      <NewVideoContent />
    </Suspense>
  );
}
