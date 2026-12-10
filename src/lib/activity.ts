import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";

export interface ActivityItem {
  id: string;
  location: string | null;
  at: string; // ISO time the purchase was verified
}

export interface ActivityFeed {
  enabled: boolean;
  items: ActivityItem[];
}

/** Latest few VERIFIED purchases. Pending and failed orders never appear. */
export async function getActivity(): Promise<ActivityFeed> {
  const settings = await getSiteSettings();
  if (!settings.activityPanelEnabled) return { enabled: false, items: [] };
  const rows = await prisma.purchase.findMany({
    where: { status: "VERIFIED", verifiedAt: { not: null } },
    orderBy: { verifiedAt: "desc" },
    take: 5,
    select: { id: true, location: true, verifiedAt: true },
  });
  return {
    enabled: true,
    items: rows.map((r) => ({ id: r.id, location: r.location, at: r.verifiedAt!.toISOString() })),
  };
}
