import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { VideoForm } from "@/components/admin/VideoForm";

async function NewVideoContent() {
  await connection();
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }
  const settings = await getSiteSettings();

  return (
    <AdminShell brandName={settings.brandName} logoUrl={settings.logoUrl}>
      <VideoForm
        mode="create"
        defaultCurrency={settings.currency}
        defaultPreviewSec={settings.defaultPreviewSeconds}
      />
    </AdminShell>
  );
}

export default function NewVideoPage() {
  return (
    <Suspense fallback={<div className="min-h-screen p-8 animate-pulse" />}>
      <NewVideoContent />
    </Suspense>
  );
}

