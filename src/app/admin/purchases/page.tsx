import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { PurchasesClient } from "@/components/admin/PurchasesClient";

async function PurchasesContent() {
  await connection();
  await requireAdmin();
  const [settings, purchases] = await Promise.all([
    getSiteSettings(),
    prisma.purchase.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
  ]);
  return (
    <AdminShell brandName={settings.brandName}>
      <PurchasesClient
        initial={purchases.map((p) => ({
          id: p.id,
          orderRef: p.orderRef,
          status: p.status,
          location: p.location,
          note: p.note,
          createdAt: p.createdAt.toISOString(),
          verifiedAt: p.verifiedAt?.toISOString() ?? null,
        }))}
      />
    </AdminShell>
  );
}

export default function AdminPurchasesPage() {
  return (
    <Suspense fallback={null}>
      <PurchasesContent />
    </Suspense>
  );
}
