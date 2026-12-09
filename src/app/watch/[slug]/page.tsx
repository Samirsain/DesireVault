import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getAgeVerificationState, verifyVideoAccess } from "@/lib/auth";
import { parseTags } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";
import { AgeGateScreen } from "@/components/watch/AgeGateScreen";
import { WatchLandingClient } from "@/components/watch/WatchLandingClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [video, settings] = await Promise.all([
    prisma.video.findUnique({ where: { slug } }),
    getSiteSettings(),
  ]);

  if (!video || !video.isEnabled) {
    return {
      title: `Release Unavailable — ${settings.brandName}`,
    };
  }

  // Never expose restricted 18+ thumbnail in public OpenGraph metadata
  const ogImage = video.isAdultRestricted
    ? "/brand/logo-app.png"
    : `/api/media/public/${video.thumbnailKey}`;

  return {
    title: `${video.title} — ${settings.brandName}`,
    description: video.isAdultRestricted
      ? "18+ Adults-Only Exclusive Release. Age verification required prior to viewing."
      : video.description.slice(0, 155),
    openGraph: {
      title: `${video.title} — ${settings.brandName}`,
      description: video.isAdultRestricted
        ? "Age-restricted exclusive digital release."
        : video.description.slice(0, 155),
      images: [ogImage],
    },
  };
}

async function WatchPageContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ access?: string }>;
}) {
  await connection();
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const accessParam = typeof sp.access === "string" ? sp.access : null;

  const [video, settings] = await Promise.all([
    prisma.video.findUnique({ where: { slug } }),
    getSiteSettings(),
  ]);

  if (!video || !video.isEnabled) {
    notFound();
  }

  if (video.isAdultRestricted) {
    const age = await getAgeVerificationState();
    if (!age.verified || age.blocked) {
      return (
        <AgeGateScreen
          videoId={video.id}
          title={video.title}
          contentAdvisory={video.contentAdvisory}
          safeTeaserUrl={
            video.safeTeaserKey ? `/api/media/public/${video.safeTeaserKey}` : null
          }
          brandName={settings.brandName}
          logoUrl={settings.logoUrl}
          ageVerificationMode={settings.ageVerificationMode}
          initiallyBlocked={age.blocked}
        />
      );
    }
  }

  const verifiedTx = await verifyVideoAccess(video.id, accessParam);

  const thumbnailUrl = video.isAdultRestricted
    ? `/api/media/protected/${video.slug}/thumbnail`
    : `/api/media/public/${video.thumbnailKey}`;

  const previewUrl = video.previewClipKey
    ? video.isAdultRestricted
      ? `/api/media/protected/${video.slug}/preview`
      : `/api/media/public/${video.previewClipKey}`
    : null;

  return (
    <WatchLandingClient
      video={{
        id: video.id,
        slug: video.slug,
        title: video.title,
        eyebrow: video.eyebrow,
        headline: video.headline,
        description: video.description,
        ctaText: video.ctaText,
        promoBanner: video.promoBanner,
        originalPricePaise: video.originalPricePaise,
        discountedPricePaise: video.discountedPricePaise,
        currency: video.currency,
        durationSeconds: video.durationSeconds,
        quality: video.quality,
        category: video.category,
        tags: parseTags(video.tags),
        thumbnailUrl,
        previewUrl,
        previewDurationSec: video.previewDurationSec || settings.defaultPreviewSeconds,
        isAdultRestricted: video.isAdultRestricted,
        contentAdvisory: video.contentAdvisory,
      }}
      settings={{
        brandName: settings.brandName,
        logoUrl: settings.logoUrl,
        defaultHeadline: settings.defaultHeadline,
        defaultDescription: settings.defaultDescription,
        defaultCtaText: settings.defaultCtaText,
        globalPromoBanner: settings.globalPromoBanner,
        socialProofEnabled: settings.socialProofEnabled,
        socialProofIntervalSec: settings.socialProofIntervalSec,
        footerText: settings.footerText,
        supportEmail: settings.supportEmail,
        termsNote: settings.termsNote,
      }}
      initiallyUnlocked={Boolean(verifiedTx)}
      accessTokenParam={accessParam}
    />
  );
}

function WatchSkeleton() {
  return (
    <div className="min-h-screen max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8 animate-pulse">
      <div className="h-12 w-44 rounded-xl bg-white/10" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 aspect-video rounded-3xl bg-white/8" />
        <div className="lg:col-span-5 h-96 rounded-3xl bg-white/8" />
      </div>
    </div>
  );
}

export default function WatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ access?: string }>;
}) {
  return (
    <Suspense fallback={<WatchSkeleton />}>
      <WatchPageContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

