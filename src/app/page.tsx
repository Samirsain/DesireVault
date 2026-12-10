import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";
import { Archivo } from "next/font/google";
import { getActivity } from "@/lib/activity";
import { isAgeVerified } from "@/lib/auth";
import { getHomeVideos } from "@/lib/home-videos";
import { getSiteSettings } from "@/lib/settings";
import { AgeGate } from "@/components/home/AgeGate";
import { BundleSection } from "@/components/home/BundleSection";
import { Showcase } from "@/components/home/Showcase";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"], display: "swap" });

async function HomeContent() {
  await connection();
  const [settings, adult, videos, activity] = await Promise.all([
    getSiteSettings(),
    isAgeVerified(),
    getHomeVideos(),
    getActivity(),
  ]);
  const showBundle = settings.purchaseSectionEnabled;
  // Until the visitor confirms 18+, the page shows behind the age dialog but takes no clicks or focus.
  const locked = !adult;

  return (
    <>
      <header inert={locked} className="sticky top-0 z-30 border-b border-rule bg-dark">
        <nav aria-label="Primary" className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6">
          <a href="#" className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper">
            <Image src="/brand/logo-mark.png" alt="" width={30} height={28} priority />
            <span className="font-display text-lg font-bold text-paper">{settings.brandName}</span>
          </a>
          <span className="flex items-center gap-3">
            <span className="font-mono text-xs font-semibold text-edge">18+</span>
            {showBundle && (
              <a
                href="#bundle"
                className="rounded-lg border border-paper/40 px-4 py-2 text-sm font-semibold text-paper transition-colors hover:bg-paper hover:text-dark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper"
              >
                Get the bundle
              </a>
            )}
          </span>
        </nav>
      </header>

      <section inert={locked} className="px-4 pt-4 pb-16 sm:px-6 sm:pt-6 sm:pb-24">
        <Showcase videos={videos} telegramUrl={showBundle ? settings.telegramUrl : ""} />
        {showBundle && (
          <BundleSection
            name={settings.bundleName}
            price={settings.bundlePrice}
            title={settings.bundleTitle}
            description={settings.bundleDescription}
            count={settings.displayedVideoCount}
            benefits={settings.bundleBenefits}
            buttonText={settings.purchaseButtonText}
            telegramUrl={settings.telegramUrl}
            activity={activity}
          />
        )}
      </section>

      <footer inert={locked} className="border-t border-rule px-4 py-8 text-sm text-ash sm:px-6">
        <section className="mx-auto flex max-w-5xl flex-col gap-1 sm:flex-row sm:justify-between">
          <p className="text-ash">Adults only (18+). All content is intended for viewers aged 18 and over.</p>
          <p className="font-mono text-xs text-edge">© {new Date().getFullYear()} {settings.brandName}</p>
        </section>
      </footer>

      {locked && <AgeGate brandName={settings.brandName} />}
    </>
  );
}

function HomeLoading() {
  return (
    <section aria-busy="true" aria-label="Loading" className="mx-auto max-w-5xl px-4 pt-20 sm:px-6">
      <span className="block aspect-video animate-pulse bg-dark-2 motion-reduce:animate-none" />
      <span className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="block aspect-video animate-pulse bg-dark-2 motion-reduce:animate-none" />
        ))}
      </span>
    </section>
  );
}

export default function HomePage() {
  return (
    <main className={`${archivo.variable} vault-home min-h-screen bg-dark font-body text-paper`}>
      <Suspense fallback={<HomeLoading />}>
        <HomeContent />
      </Suspense>
    </main>
  );
}
