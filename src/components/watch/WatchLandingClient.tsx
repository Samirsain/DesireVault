"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Film,
  HeadphonesIcon,
  Lock,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { Badge } from "@/components/ui/badge";
import { DesireLogo } from "@/components/brand/DesireLogo";
import { CheckoutModal } from "@/components/watch/CheckoutModal";
import { PreviewPlayer } from "@/components/watch/PreviewPlayer";
import { SecureVideoPlayer } from "@/components/watch/SecureVideoPlayer";
import { SocialProofPopup } from "@/components/watch/SocialProofPopup";
import { calculateDiscountPercent, formatDuration, formatPrice, qualityLabel } from "@/lib/format";

export interface PublicWatchVideoDTO {
  id: string;
  slug: string;
  title: string;
  eyebrow: string;
  headline: string | null;
  description: string;
  ctaText: string | null;
  promoBanner: string | null;
  originalPricePaise: number;
  discountedPricePaise: number;
  currency: string;
  durationSeconds: number;
  quality: string;
  category: string;
  tags: string[];
  thumbnailUrl: string;
  previewUrl: string | null;
  previewDurationSec: number;
  isAdultRestricted: boolean;
  contentAdvisory: string | null;
}

export interface PublicSettingsDTO {
  brandName: string;
  logoUrl: string;
  defaultHeadline: string;
  defaultDescription: string;
  defaultCtaText: string;
  globalPromoBanner: string | null;
  socialProofEnabled: boolean;
  socialProofIntervalSec: number;
  footerText: string;
  supportEmail: string;
  termsNote: string;
}

interface WatchLandingClientProps {
  video: PublicWatchVideoDTO;
  settings: PublicSettingsDTO;
  initiallyUnlocked: boolean;
  accessTokenParam: string | null;
}

export function WatchLandingClient({
  video,
  settings,
  initiallyUnlocked,
  accessTokenParam,
}: WatchLandingClientProps) {
  const [unlocked, setUnlocked] = useState(initiallyUnlocked);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [savedAccessLink, setSavedAccessLink] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const discount = calculateDiscountPercent(video.originalPricePaise, video.discountedPricePaise);
  const headline = video.headline || video.title;
  const ctaText = video.ctaText || settings.defaultCtaText;
  const promoBanner = video.promoBanner || settings.globalPromoBanner;

  useEffect(() => {
    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        videoId: video.id,
        eventType: "PAGE_VIEW",
        referrer: typeof document !== "undefined" ? document.referrer : undefined,
      }),
    }).catch(() => {});
  }, [video.id]);

  function handleBuyNowClick() {
    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId: video.id, eventType: "BUY_NOW_CLICK" }),
    }).catch(() => {});
    setCheckoutOpen(true);
  }

  function handlePreviewPlay() {
    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId: video.id, eventType: "PREVIEW_PLAY" }),
    }).catch(() => {});
  }

  async function copyAccessLink() {
    if (!savedAccessLink) return;
    const full = `${window.location.origin}${savedAccessLink}`;
    await navigator.clipboard.writeText(full);
    setCopiedLink(true);
    toast.success("Private access link copied!");
    setTimeout(() => setCopiedLink(false), 2500);
  }

  return (
    <div className="min-h-screen flex flex-col pb-24 md:pb-0 bg-[#FAF7F5] text-[#1A1417]">
      {/* A. Minimal Light Premium Header */}
      <header className="sticky top-0 z-30 border-b border-black/8 bg-white/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <DesireLogo brandName={settings.brandName} logoUrl={settings.logoUrl} href="/" />
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#9E2248]/25 bg-[#F9EDF1] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#8E1C3F]">
              <Sparkles className="size-3" /> Exclusive Content
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 sm:px-3 py-1 text-[11px] font-semibold text-emerald-700">
              <ShieldCheck className="size-3.5" />
              <span className="hidden xs:inline">Secure Payment</span>
              <span className="xs:hidden">Secure</span>
            </span>
          </div>
        </div>
      </header>

      {/* Promotional Offer Banner */}
      {promoBanner && !unlocked && (
        <div className="border-b border-[#9E2248]/15 bg-[#F9EDF1] py-2 px-4 text-center">
          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-[#841A3B]">
            {promoBanner}
          </p>
        </div>
      )}

      {/* Main Content Area: Mobile-first App Feel + Desktop Widescreen Split */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-10 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
          {/* B. Video Preview / Unlocked Player Column */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-7 space-y-4"
          >
            <div className="rounded-3xl p-1.5 sm:p-2 bg-white border border-black/8 shadow-[0_24px_60px_-22px_rgba(26,20,23,0.18)]">
              {unlocked ? (
                <SecureVideoPlayer
                  slug={video.slug}
                  videoId={video.id}
                  title={video.title}
                  quality={video.quality}
                  accessTokenParam={accessTokenParam}
                />
              ) : (
                <PreviewPlayer
                  videoId={video.id}
                  title={video.title}
                  thumbnailUrl={video.thumbnailUrl}
                  previewUrl={video.previewUrl}
                  durationSeconds={video.durationSeconds}
                  previewDurationSec={video.previewDurationSec}
                  quality={video.quality}
                  ctaText={ctaText}
                  onUnlockClick={handleBuyNowClick}
                  onPreviewPlay={handlePreviewPlay}
                />
              )}
            </div>

            {/* Instant Access Link Receipt Card after purchase */}
            {unlocked && savedAccessLink && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="size-4" /> Save Your Private Access Link
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    Bookmark or copy this link to re-open the full video anytime without an account.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={copiedLink ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  label={copiedLink ? "Copied" : "Copy Access Link"}
                  onClick={copyAccessLink}
                />
              </motion.div>
            )}

            {/* Tags & Specs Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-[#F9EDF1] border border-[#9E2248]/25 text-[#8E1C3F] font-semibold">
                  {video.category}
                </Badge>
                {video.isAdultRestricted && (
                  <Badge className="bg-[#9E2248] text-white border-0 font-bold">
                    18+ Verified
                  </Badge>
                )}
                {video.tags.map((tag) => (
                  <Token key={tag} size="sm" label={`#${tag}`} />
                ))}
              </div>

              <div className="flex items-center gap-4 text-xs text-[#615459]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Clock className="size-3.5 text-[#9E2248]" />
                  {formatDuration(video.durationSeconds)}
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Film className="size-3.5 text-[#9E2248]" />
                  {qualityLabel(video.quality)}
                </span>
              </div>
            </div>
          </motion.section>

          {/* C, D, E. Sales Copy, Pricing & Purchase Card */}
          <motion.aside
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.06 }}
            className="lg:col-span-5 lg:sticky lg:top-24"
          >
            <Card padding={6} elevation="med" width="100%">
              <VStack gap={5}>
                {/* C. Sales Copy */}
                <VStack gap={3}>
                  <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#9E2248]/20 bg-[#F9EDF1] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#8E1C3F]">
                    {video.eyebrow}
                  </span>
                  <Heading level={1} type="display-2">
                    {headline}
                  </Heading>
                  <Text size="base" weight="semibold" color="primary">
                    {settings.defaultHeadline}
                  </Text>
                  <Text size="sm" color="secondary">
                    {video.description || settings.defaultDescription}
                  </Text>
                </VStack>

                {unlocked ? (
                  <div className="w-full rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-1.5">
                    <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                      <CheckCircle2 className="size-5" />
                      Full Video Access Unlocked
                    </div>
                    <p className="text-xs text-emerald-700 leading-relaxed">
                      Your purchase is verified. Enjoy full {qualityLabel(video.quality)} playback
                      directly in the cinema player above.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* D. Pricing Section */}
                    <div className="w-full rounded-2xl border border-black/8 bg-[#FAF7F5] p-4 sm:p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#615459]">
                          Limited-Time Special Offer
                        </span>
                        {discount > 0 && (
                          <span className="rounded-full dv-cta-gradient px-3 py-0.5 text-xs font-bold text-white shadow-xs">
                            {discount}% OFF
                          </span>
                        )}
                      </div>

                      <div className="flex items-baseline gap-3">
                        <span className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1A1417] tabular-nums">
                          {formatPrice(video.discountedPricePaise, video.currency)}
                        </span>
                        {discount > 0 && (
                          <span className="text-lg text-[#8D7F85] line-through tabular-nums">
                            {formatPrice(video.originalPricePaise, video.currency)}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                        <Zap className="size-3.5" />
                        Instant access immediately after successful payment
                      </p>
                    </div>

                    {/* E. Purchase CTA Button */}
                    <VStack gap={3} width="100%">
                      <motion.button
                        type="button"
                        onClick={handleBuyNowClick}
                        whileHover={{ scale: 1.015 }}
                        whileTap={{ scale: 0.985 }}
                        className="w-full h-14 rounded-2xl dv-cta-gradient text-white font-bold text-sm sm:text-base tracking-wide shadow-[0_14px_34px_-10px_rgba(158,34,72,0.55)] hover:brightness-110 transition flex items-center justify-center gap-2.5"
                      >
                        <Lock className="size-4" />
                        <span>{ctaText}</span>
                      </motion.button>

                      <div className="grid grid-cols-3 gap-2 text-center pt-1">
                        <div className="rounded-xl bg-[#FAF7F5] border border-black/8 py-2 px-1 text-[11px] font-medium text-[#5A4D52]">
                          Secure checkout
                        </div>
                        <div className="rounded-xl bg-[#FAF7F5] border border-black/8 py-2 px-1 text-[11px] font-medium text-[#5A4D52]">
                          Instant access
                        </div>
                        <div className="rounded-xl bg-[#FAF7F5] border border-black/8 py-2 px-1 text-[11px] font-medium text-[#5A4D52]">
                          {video.quality === "4K" ? "4K playback" : "HD playback"}
                        </div>
                      </div>

                      <p className="text-[11px] text-center text-[#615459]">
                        UPI · Debit / Credit Cards · Net Banking · Digital Wallets
                      </p>
                    </VStack>
                  </>
                )}
              </VStack>
            </Card>
          </motion.aside>
        </div>

        <Divider />

        {/* F. Trust Section */}
        <section className="space-y-5">
          <Heading level={2} type="display-3">
            Why Viewers Choose {settings.brandName}
          </Heading>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: ShieldCheck,
                title: "Secure Payment Processing",
                desc: "Every UPI, Card, and Net Banking transaction is verified server-side via cryptographic webhook signatures.",
              },
              {
                icon: Zap,
                title: "Instant Digital Delivery",
                desc: "No registration or account creation required. Unlock full playback the moment your payment settles.",
              },
              {
                icon: Film,
                title: "High-Quality Video",
                desc: `Stream in ${qualityLabel(video.quality)} with smooth seeking across mobile and widescreen displays.`,
              },
              {
                icon: HeadphonesIcon,
                title: "Dedicated Support",
                desc: `Need help with your order link? Reach private concierge support at ${settings.supportEmail}.`,
              },
            ].map((item) => (
              <Card key={item.title} padding={5} elevation="low">
                <VStack gap={3}>
                  <div className="size-10 rounded-xl bg-[#F9EDF1] border border-[#9E2248]/20 flex items-center justify-center text-[#9E2248]">
                    <item.icon className="size-5" />
                  </div>
                  <Text size="sm" weight="semibold">
                    {item.title}
                  </Text>
                  <Text size="sm" color="secondary">
                    {item.desc}
                  </Text>
                </VStack>
              </Card>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-black/8 bg-white py-6 px-4 text-center space-y-1">
        <p className="text-xs text-[#615459]">{settings.footerText}</p>
        <p className="text-[11px] text-[#7A6C71]">
          {settings.termsNote} · Support: {settings.supportEmail}
        </p>
      </footer>

      {/* Mobile Sticky Bottom Buy Bar */}
      {!unlocked && (
        <div className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 backdrop-blur-xl px-4 py-3 flex items-center justify-between gap-3 shadow-[0_-8px_24px_rgba(26,20,23,0.10)]">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-[#1A1417] tabular-nums">
                {formatPrice(video.discountedPricePaise, video.currency)}
              </span>
              {discount > 0 && (
                <span className="text-xs text-[#8D7F85] line-through tabular-nums">
                  {formatPrice(video.originalPricePaise, video.currency)}
                </span>
              )}
            </div>
            <p className="text-[10px] text-emerald-700 font-medium truncate">
              Instant Access · No Login
            </p>
          </div>
          <Button
            variant="primary"
            size="md"
            label={ctaText}
            onClick={handleBuyNowClick}
          />
        </div>
      )}

      {/* Social Proof Floating Notifications */}
      <SocialProofPopup
        slug={video.slug}
        enabled={settings.socialProofEnabled}
        intervalSec={settings.socialProofIntervalSec}
      />

      {/* Express Payment Modal */}
      <CheckoutModal
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        video={video}
        brandName={settings.brandName}
        onUnlocked={(link) => {
          setUnlocked(true);
          if (link) setSavedAccessLink(link);
        }}
      />
    </div>
  );
}
