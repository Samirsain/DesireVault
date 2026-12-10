import { prisma } from "@/lib/prisma";
import { parseVideoSource, type SourceType } from "@/lib/video-source";

export interface HomeVideo {
  id: string;
  frame: number; // stable frame number shown wherever this video appears
  title: string;
  type: SourceType | null; // null = the saved link is no longer a supported source
  playUrl: string | null;
  posterUrl: string | null;
  durationSeconds: number | null;
}

/** Featured video first, then up to four cards: chosen slots 1-4, then display order. */
export async function getHomeVideos(): Promise<HomeVideo[]> {
  const active = await prisma.video.findMany({
    where: { isActive: true },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
  });
  if (active.length === 0) return [];

  const featured = active.find((v) => v.isFeatured) ?? active[0];
  const rest = active.filter((v) => v.id !== featured.id);
  const slotted = rest.filter((v) => v.homeSlot != null).sort((a, b) => a.homeSlot! - b.homeSlot!);
  const fill = rest.filter((v) => v.homeSlot == null);
  const cards = [...slotted, ...fill].slice(0, 4);

  return [featured, ...cards].map((v, index) => {
    const source = parseVideoSource(v.sourceUrl);
    return {
      id: v.id,
      frame: index + 1,
      title: v.title,
      type: source.ok ? source.type : null,
      playUrl: source.ok ? source.playUrl : null,
      posterUrl: v.thumbnailUrl || (source.ok ? source.posterUrl : null),
      durationSeconds: v.durationSeconds,
    };
  });
}
