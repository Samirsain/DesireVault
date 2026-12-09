import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

async function AdminDashboardContent() {
  await connection();
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }
  const settings = await getSiteSettings();

  return (
    <AdminShell brandName={settings.brandName} logoUrl={settings.logoUrl}>
      <AdminDashboardClient currency={settings.currency} />
    </AdminShell>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen p-8 animate-pulse" />}>
      <AdminDashboardContent />
    </Suspense>
  );
}

