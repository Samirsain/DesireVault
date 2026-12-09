"use client";

import Image from "next/image";
import Link from "next/link";
import type { PointerEvent, ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import {
  calculateDiscountPercent,
  formatDuration,
  formatPrice,
  qualityLabel,
} from "@/lib/format";

export interface ShowcaseVideoItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  promoBanner: string | null;
  originalPricePaise: number;
  discountedPricePaise: number;
  currency: string;
  durationSeconds: number;
  quality: string;
  category: string;
  tags: string[];
  hasPreview: boolean;
  previewDurationSec: number;
  publicImageUrl: string | null;
  isAdultRestricted: boolean;
}

interface CatalogShowcaseProps {
  videos: ShowcaseVideoItem[];
  settings: {
    brandName: string;
    defaultHeadline: string;
    defaultDescription: string;
    globalPromoBanner: string | null;
    footerText: string;
    supportEmail: string;
    termsNote: string;
  };
}

const QUALITY_RANK: Record<string, number> = { HD: 0, FULL_HD: 1, "4K": 2 };

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blotter";
const label = "font-label text-xs font-medium uppercase tracking-spaced";

export function CatalogShowcase({ videos, settings }: CatalogShowcaseProps) {
  const lead = videos[0];
  const bestQuality = videos.reduce<string | null>(
    (best, v) =>
      best === null || (QUALITY_RANK[v.quality] ?? 0) > (QUALITY_RANK[best] ?? 0)
        ? v.quality
        : best,
    null
  );

  return (
    <section className="lamp-light flex min-h-screen flex-col overflow-x-clip bg-board font-label text-blotter selection:bg-blotter selection:text-satin">
      {settings.globalPromoBanner && (
        <p className={`${label} bg-board-deep px-4 py-2 text-center text-foil`}>
          {settings.globalPromoBanner}
        </p>
      )}

      <header className="border-b border-foil/25">
        <nav
          aria-label="Primary"
          className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6"
        >
          <Link href="/" className={`flex items-center gap-3 ${focusRing}`}>
            <Image
              src="/brand/logo-app.png"
              alt=""
              width={36}
              height={36}
              loading="eager"
              className="size-9"
            />
            <span className="font-display text-2xl text-blotter">{settings.brandName}</span>
          </Link>
          <ul className={`${label} flex items-center gap-6`}>
            <li className="hidden text-blotter/75 sm:block">No account · Instant access</li>
            <li>
              <a
                href="#collection"
                className={`text-blotter decoration-foil underline-offset-8 hover:underline ${focusRing}`}
              >
                The collection
              </a>
            </li>
          </ul>
        </nav>
      </header>

      <section
        aria-labelledby="house-line"
        className="mx-auto w-full max-w-5xl px-4 pt-6 sm:px-6 md:pt-8"
      >
        <header className="grid gap-3 md:grid-cols-12 md:items-end md:gap-8">
          <Heading
            level={1}
            id="house-line"
            textWrap="balance"
            className="animate-reveal-up font-display text-4xl leading-none font-normal motion-reduce:animate-none md:col-span-8 md:text-3xl"
          >
            {settings.defaultHeadline}
          </Heading>
          <p className="animate-fade-up motion-reduce:animate-none md:col-span-4 md:pb-1">
            <Text size="base" color="secondary" textWrap="pretty">
              {settings.defaultDescription}
            </Text>
          </p>
        </header>

        {lead ? <PresentationBox video={lead} /> : <EmptyBox />}
      </section>

      {videos.length > 0 && <Collection videos={videos} />}

      <section
        aria-labelledby="access-title"
        className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 md:py-24"
      >
        <Heading
          level={2}
          id="access-title"
          className="font-display text-3xl font-normal md:text-4xl"
        >
          How access works
        </Heading>
        <span aria-hidden="true" className="draw-on-view mt-8 block h-px bg-foil/40" />
        <dl className="grid sm:grid-cols-2 lg:grid-cols-4">
          <Fact term="Access">Instant, the moment your payment is confirmed.</Fact>
          <Fact term="Account">None. Pay per release, with nothing to sign up for.</Fact>
          <Fact term="Playback">Protected streaming through a private, expiring access link.</Fact>
          {bestQuality && <Fact term="Quality">Up to {qualityLabel(bestQuality)}.</Fact>}
        </dl>
        {settings.termsNote && (
          <p className="mt-8 max-w-prose text-sm text-blotter/75">{settings.termsNote}</p>
        )}
      </section>

      <footer className="mt-auto border-t border-foil/30 bg-board-deep">
        <VStack
          gap={2}
          className="mx-auto w-full max-w-6xl px-4 py-8 text-sm text-blotter/75 sm:flex-row sm:items-center sm:justify-between sm:px-6"
        >
          <p>{settings.footerText}</p>
          <HStack gap={4} vAlign="center">
            <a
              href={`mailto:${settings.supportEmail}`}
              className={`decoration-foil underline-offset-4 hover:text-blotter hover:underline ${focusRing}`}
            >
              {settings.supportEmail}
            </a>
            <Link
              href="/admin"
              className={`decoration-foil underline-offset-4 hover:text-blotter hover:underline ${focusRing}`}
            >
              Admin console
            </Link>
          </HStack>
        </VStack>
      </footer>
    </section>
  );
}

/* The newest release, presented flat as an opened box: the still under a lifting satin lid,
   the specs and the unlock in the tray beneath it. */
function PresentationBox({ video }: { video: ShowcaseVideoItem }) {
  const href = `/watch/${video.slug}`;
  const price = formatPrice(video.discountedPricePaise, video.currency);
  const discount = calculateDiscountPercent(video.originalPricePaise, video.discountedPricePaise);

  const followPointer = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--px", `${((e.clientX - r.left) / r.width) * 100}%`);
    e.currentTarget.style.setProperty("--py", `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  return (
    <article aria-labelledby={`lead-${video.id}`} className="relative mt-5 md:mt-7">
      <figure
        onPointerMove={followPointer}
        className="group/lid border border-b-0 border-foil/50 bg-satin p-2 shadow-lid sm:p-3"
      >
        <Link
          href={href}
          tabIndex={-1}
          aria-hidden="true"
          className="relative block aspect-video overflow-hidden bg-ink outline outline-foil/30 md:aspect-12/5"
        >
          <Still
            video={video}
            sizes="(min-width: 1024px) 1000px, 100vw"
            isLead
          />
          <span className="pointer-light pointer-events-none absolute inset-0 opacity-0 mix-blend-soft-light transition-opacity duration-500 group-hover/lid:opacity-100 motion-reduce:hidden" />
          <span className="absolute inset-0 flex animate-lid-lift items-center justify-center border-b border-foil/50 bg-satin motion-reduce:hidden">
            <Image src="/brand/logo-mark.png" alt="" width={72} height={67} className="w-14 opacity-80 md:w-16" />
          </span>
        </Link>
      </figure>

      <section className="relative z-10 border border-foil/50 bg-satin shadow-tray">
        <VStack
          gap={4}
          className="animate-pour px-5 py-5 motion-reduce:animate-none sm:px-8 md:grid md:grid-cols-12 md:items-center md:gap-8 md:py-6"
        >
          <VStack gap={2} className="md:col-span-6">
            <Heading
              level={2}
              id={`lead-${video.id}`}
              textWrap="balance"
              className="relative w-fit font-display text-3xl leading-tight font-normal text-foil after:pointer-events-none after:absolute after:inset-0 after:animate-glint after:bg-linear-to-r after:from-transparent after:from-45% after:via-blotter/45 after:via-50% after:to-transparent after:to-55% after:bg-no-repeat after:mix-blend-soft-light motion-reduce:after:hidden md:text-4xl"
            >
              {video.title}
            </Heading>
            <p className="hidden text-sm text-blotter/80 sm:line-clamp-2">{video.description}</p>
          </VStack>

          <SpecSlots video={video} className="md:col-span-3" />

          <VStack gap={2} className="md:col-span-3">
            <Button
              as={Link}
              href={href}
              variant="primary"
              size="lg"
              width="100%"
              label={`Unlock for ${price}`}
            />
            {video.promoBanner && <p className={`${label} text-foil`}>{video.promoBanner}</p>}
            {discount > 0 && (
              <p className="text-sm text-blotter/75">
                You save{" "}
                {formatPrice(video.originalPricePaise - video.discountedPricePaise, video.currency)}
              </p>
            )}
          </VStack>

          {video.hasPreview && (
            <TesterStrip
              video={video}
              href={href}
              layout="inline"
              className="md:col-span-12 xl:hidden"
            />
          )}
        </VStack>
      </section>

      {video.hasPreview && <TesterStrip video={video} href={href} layout="edge" />}
    </article>
  );
}

/* Quality, runtime and price always sit in the same three slots, in the same order. */
function SpecSlots({
  video,
  compact = false,
  className = "",
}: {
  video: ShowcaseVideoItem;
  compact?: boolean;
  className?: string;
}) {
  const discount = calculateDiscountPercent(video.originalPricePaise, video.discountedPricePaise);
  const value = compact ? "text-sm" : "text-base sm:text-lg md:text-base";

  return (
    <dl
      className={`grid grid-cols-3 ${compact ? "" : "border-y border-foil/30 md:grid-cols-1 md:border-y-0"} ${className}`}
    >
      <Slot term="Quality" compact={compact}>
        <span className={value}>{qualityLabel(video.quality)}</span>
      </Slot>
      <Slot term="Runtime" compact={compact}>
        <time dateTime={`PT${video.durationSeconds}S`} className={`${value} tabular-nums`}>
          {formatDuration(video.durationSeconds)}
        </time>
      </Slot>
      <Slot term="Price" compact={compact}>
        <span className={`${value} font-medium tabular-nums`}>
          {formatPrice(video.discountedPricePaise, video.currency)}
        </span>
        {discount > 0 && (
          <s className="ml-2 text-xs text-blotter/60 tabular-nums">
            {formatPrice(video.originalPricePaise, video.currency)}
          </s>
        )}
      </Slot>
    </dl>
  );
}

function Slot({ term, compact, children }: { term: string; compact: boolean; children: ReactNode }) {
  return (
    <VStack
      gap={1}
      className={
        compact
          ? "pr-3"
          : "border-foil/30 py-3 pr-3 not-first:border-l not-first:pl-3 md:flex-row md:items-baseline md:justify-between md:border-b md:py-2 md:pr-0 md:not-first:border-l-0 md:not-first:pl-0 md:last:border-b-0"
      }
    >
      <dt className={`${label} text-foil`}>{term}</dt>
      <dd className="text-blotter">{children}</dd>
    </VStack>
  );
}

/* The preview is a perfumer's tester strip: hover or focus dips it in the accent. */
function TesterStrip({
  video,
  href,
  layout,
  className = "",
}: {
  video: ShowcaseVideoItem;
  href: string;
  layout: "edge" | "inline";
  className?: string;
}) {
  const seconds = formatDuration(video.previewDurationSec);
  const text = video.isAdultRestricted ? "Preview after age check" : "Try the preview";
  const short = video.isAdultRestricted ? "18+ preview" : "Preview";
  const aria = `${text}: ${seconds} of ${video.title}`;

  if (layout === "inline") {
    return (
      <Link
        href={href}
        aria-label={aria}
        className={`group/strip relative flex items-center justify-between overflow-hidden bg-blotter px-4 py-3 text-satin shadow-strip ${focusRing} ${className}`}
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 origin-right scale-x-20 bg-dip transition-transform duration-700 ease-pour group-hover/strip:scale-x-100 motion-reduce:transition-none"
        />
        <span
          className={`${label} relative transition-colors duration-300 group-hover/strip:text-blotter group-hover/strip:delay-300`}
        >
          {text}
        </span>
        <span className="relative text-xs text-blotter tabular-nums">{seconds}</span>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      aria-label={aria}
      className={`group/strip absolute -right-16 bottom-8 z-0 hidden h-56 w-16 xl:block ${focusRing}`}
    >
      <span className="block h-full animate-strip-out motion-reduce:animate-none">
        <span className="relative flex h-full rotate-6 flex-col items-center justify-between overflow-hidden bg-blotter pt-4 pb-3 text-satin shadow-strip transition-transform duration-500 ease-pour group-hover/strip:translate-x-3 group-hover/strip:rotate-3 group-focus-visible/strip:translate-x-3 motion-reduce:transition-none">
          <span
            aria-hidden="true"
            className="absolute inset-0 origin-bottom scale-y-20 bg-dip transition-transform duration-700 ease-pour group-hover/strip:scale-y-100 group-focus-visible/strip:scale-y-100 motion-reduce:transition-none"
          />
          <span
            className={`${label} text-vertical relative transition-colors duration-300 group-hover/strip:text-blotter group-hover/strip:delay-300 group-focus-visible/strip:text-blotter group-focus-visible/strip:delay-300`}
          >
            {short}
          </span>
          <span className="relative text-xs text-blotter tabular-nums">{seconds}</span>
        </span>
      </span>
    </Link>
  );
}

/* The full collection as the counter's price list, newest first. */
function Collection({ videos }: { videos: ShowcaseVideoItem[] }) {
  return (
    <section
      id="collection"
      aria-labelledby="collection-title"
      className="mt-16 scroll-mt-4 bg-board-deep md:mt-24"
    >
      <VStack className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 md:py-16">
        <header className="flex items-baseline justify-between gap-4 border-b border-foil/40 pb-4">
          <Heading
            level={2}
            id="collection-title"
            className="font-display text-3xl font-normal md:text-4xl"
          >
            The collection
          </Heading>
          <p className={`${label} text-blotter/75`}>
            {videos.length} {videos.length === 1 ? "release" : "releases"}
          </p>
        </header>
        <ol>
          {videos.map((v) => (
            <ReleaseRow key={v.id} video={v} />
          ))}
        </ol>
      </VStack>
    </section>
  );
}

function ReleaseRow({ video }: { video: ShowcaseVideoItem }) {
  return (
    <li className="group/row relative flex flex-wrap items-start gap-4 py-5 transition-colors duration-300 hover:bg-satin/40 md:flex-nowrap md:items-center md:gap-8 md:px-3">
      <span
        aria-hidden="true"
        className="draw-on-view absolute inset-x-0 bottom-0 h-px bg-foil/35"
      />
      <figure className="develop-on-view relative aspect-video w-28 shrink-0 overflow-hidden border border-foil/30 bg-ink sm:w-36 md:w-48">
        <Still video={video} sizes="(min-width: 768px) 192px, 144px" />
      </figure>

      <VStack gap={1} className="min-w-0 flex-1">
        <h3 className="font-display text-xl leading-snug md:text-2xl">
          <Link
            href={`/watch/${video.slug}`}
            className={`after:absolute after:inset-0 group-hover/row:text-foil ${focusRing}`}
          >
            {video.title}
          </Link>
        </h3>
        <p className={`${label} text-foil`}>{video.category}</p>
        <Text as="p" size="sm" color="secondary" maxLines={1} hasTruncateTooltip={false}>
          {video.description}
        </Text>
      </VStack>

      <SpecSlots video={video} compact className="w-full md:w-80 md:shrink-0" />

      <span
        aria-hidden="true"
        className={`${label} hidden items-center gap-2 text-foil transition-colors group-hover/row:text-blotter md:flex`}
      >
        Unlock
        <ArrowRight className="size-4 transition-transform duration-300 ease-pour group-hover/row:translate-x-1 motion-reduce:transition-none" />
      </span>
    </li>
  );
}

/* A release still, or a sealed panel when an 18+ release has no safe teaser. */
function Still({
  video,
  sizes,
  isLead = false,
}: {
  video: ShowcaseVideoItem;
  sizes: string;
  isLead?: boolean;
}) {
  if (!video.publicImageUrl) {
    return (
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-ink p-3 text-center md:gap-4">
        <Image
          src="/brand/logo-mark.png"
          alt=""
          width={128}
          height={119}
          className={isLead ? "w-20 md:w-32" : "w-1/5 max-w-14"}
        />
        <span className={`${label} text-foil ${isLead ? "md:text-sm" : ""}`}>
          {isLead ? "Sealed until you confirm you are 18+" : "Sealed · 18+"}
        </span>
      </span>
    );
  }

  return (
    <Image
      src={video.publicImageUrl}
      alt=""
      fill
      loading={isLead ? "eager" : "lazy"}
      fetchPriority={isLead ? "high" : "auto"}
      sizes={sizes}
      className={
        isLead
          ? "animate-still-settle object-cover motion-reduce:animate-none"
          : "object-cover transition-transform duration-700 ease-pour group-hover/row:scale-105 motion-reduce:transition-none"
      }
    />
  );
}

function EmptyBox() {
  return (
    <article aria-labelledby="empty-title" className="mt-6 md:mt-8">
      <figure className="relative aspect-video border border-b-0 border-foil/50 bg-ink">
        <span className="absolute inset-0 flex items-center justify-center">
          <Image src="/brand/logo-mark.png" alt="" width={96} height={90} />
        </span>
      </figure>
      <section className="border border-foil/50 bg-satin shadow-tray">
        <VStack gap={4} className="px-5 py-8 sm:px-10">
          <Heading
            level={2}
            id="empty-title"
            className="font-display text-3xl font-normal text-foil"
          >
            No releases published yet
          </Heading>
          <Text as="p" color="secondary">
            Upload your first release from the Admin Studio and it appears here, with its own
            landing page.
          </Text>
          <Button
            as={Link}
            href="/admin/videos/new"
            variant="primary"
            size="lg"
            label="Open Admin Studio"
          />
        </VStack>
      </section>
    </article>
  );
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <VStack
      gap={2}
      className="relative py-5 sm:pr-6 lg:not-first:border-l lg:not-first:border-foil/25 lg:not-first:pl-6"
    >
      <span
        aria-hidden="true"
        className="draw-on-view absolute inset-x-0 bottom-0 h-px bg-foil/25 lg:hidden"
      />
      <dt className={`${label} text-foil`}>{term}</dt>
      <dd className="text-blotter">{children}</dd>
    </VStack>
  );
}
