import { Suspense } from "react";
import { connection } from "next/server";
import { Bodoni_Moda, Jost } from "next/font/google";
import { Theme } from "@astryxdesign/core/theme";
import { attarTheme } from "@/themes/attar/attar.js";
import "@/themes/attar/attar.css";
import { parseTags } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";
import { CatalogShowcase } from "@/components/home/CatalogShowcase";

const bodoni = Bodoni_Moda({
  variable: "--font-bodoni",
  subsets: ["latin"],
  axes: ["opsz"],
  style: ["normal", "italic"],
  display: "swap",
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
  display: "swap",
});

async function HomeCatalogContent() {
  await connection();
  const [settings, videos] = await Promise.all([
    getSiteSettings(),
    prisma.video.findMany({
      where: { isEnabled: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // Never expose restricted 18+ thumbnails publicly on catalog
  const safeVideos = videos.map((v) => ({
    id: v.id,
    slug: v.slug,
    title: v.title,
    description: v.description,
    promoBanner: v.promoBanner,
    originalPricePaise: v.originalPricePaise,
    discountedPricePaise: v.discountedPricePaise,
    currency: v.currency,
    durationSeconds: v.durationSeconds,
    quality: v.quality,
    category: v.category,
    tags: parseTags(v.tags),
    hasPreview: Boolean(v.previewClipKey),
    previewDurationSec: v.previewDurationSec,
    publicImageUrl: v.isAdultRestricted
      ? v.safeTeaserKey
        ? `/api/media/public/${v.safeTeaserKey}`
        : null
      : `/api/media/public/${v.thumbnailKey}`,
    isAdultRestricted: v.isAdultRestricted,
  }));

  return (
    <CatalogShowcase
      videos={safeVideos}
      settings={{
        brandName: settings.brandName,
        defaultHeadline: settings.defaultHeadline,
        defaultDescription: settings.defaultDescription,
        globalPromoBanner: settings.globalPromoBanner,
        footerText: settings.footerText,
        supportEmail: settings.supportEmail,
        termsNote: settings.termsNote,
      }}
    />
  );
}

function CounterLoading() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading the collection"
      className="min-h-screen bg-board px-4 pt-28"
    >
      <span className="mx-auto block aspect-video w-full max-w-3xl animate-pulse bg-satin motion-reduce:animate-none" />
      <span className="mx-auto block h-44 w-full max-w-3xl border-t border-foil/40 bg-satin/70" />
    </section>
  );
}

export default function HomePage() {
  return (
    <main className={`${bodoni.variable} ${jost.variable} flex flex-1 flex-col`}>
      <Theme theme={attarTheme} mode="light">
        <Suspense fallback={<CounterLoading />}>
          <HomeCatalogContent />
        </Suspense>
      </Theme>
    </main>
  );
}
