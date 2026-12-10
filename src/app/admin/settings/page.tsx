import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { SettingsForm } from "@/components/admin/SettingsForm";

async function SettingsContent() {
  await connection();
  await requireAdmin();
  const s = await getSiteSettings();
  return (
    <AdminShell brandName={s.brandName}>
      <SettingsForm
        initial={{
          brandName: s.brandName,
          bundleName: s.bundleName,
          bundlePrice: s.bundlePrice,
          bundleTitle: s.bundleTitle,
          bundleDescription: s.bundleDescription,
          displayedVideoCount: s.displayedVideoCount,
          bundleBenefits: s.bundleBenefits,
          purchaseButtonText: s.purchaseButtonText,
          telegramUrl: s.telegramUrl,
          purchaseSectionEnabled: s.purchaseSectionEnabled,
          activityPanelEnabled: s.activityPanelEnabled,
        }}
      />
    </AdminShell>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsContent />
    </Suspense>
  );
}
