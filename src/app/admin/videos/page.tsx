import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminVideosClient } from "@/components/admin/AdminVideosClient";

async function AdminVideosContent() {
  await connection();
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }
  const settings = await getSiteSettings();

  return (
    <AdminShell brandName={settings.brandName} logoUrl={settings.logoUrl}>
      <AdminVideosClient />
    </AdminShell>
  );
}

export default function AdminVideosPage() {
  return (
    <Suspense fallback={<div className="min-h-screen p-8 animate-pulse" />}>
      <AdminVideosContent />
    </Suspense>
  );
}

