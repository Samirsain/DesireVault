import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";

async function AdminSettingsContent() {
  await connection();
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }
  const settings = await getSiteSettings();

  return (
    <AdminShell brandName={settings.brandName} logoUrl={settings.logoUrl}>
      <AdminSettingsClient />
    </AdminShell>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen p-8 animate-pulse" />}>
      <AdminSettingsContent />
    </Suspense>
  );
}

