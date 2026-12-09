import "./globals.css";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist_Mono, Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug } from "@/astryx-themes";
import { Toaster } from "@/components/ui/sonner";
import { getSiteSettings } from "@/lib/settings";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: "DesireVault — Exclusive Private Video Releases",
  description:
    "Instant access to private, high-definition digital releases with secure checkout and protected streaming.",
};

async function DynamicBrandVariables() {
  const settings = await getSiteSettings();
  const safeHex = (val: string, fallback: string) =>
    /^#[0-9A-Fa-f]{6}$/.test(val) ? val : fallback;

  const p = safeHex(settings.primaryColor, "#9E2248");
  const s = safeHex(settings.secondaryColor, "#1A1417");
  const a = safeHex(settings.accentColor, "#C83A65");

  // Keep ink dark & legible in light theme if legacy seed had pale ivory secondary
  const inkSecondary =
    s.toUpperCase() === "#EDE8DF" || s.toUpperCase() === "#F2EDE4" ? "#1A1417" : s;

  return (
    <style
      dangerouslySetInnerHTML={{
        __html: `:root { --brand-primary: ${p}; --brand-secondary: ${inkSecondary}; --brand-accent: ${a}; }`,
      }}
    />
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${playfair.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col dv-ambient-bg">
        <Theme theme={themes[defaultThemeSlug]} mode="light">
          <Suspense fallback={null}>
            <DynamicBrandVariables />
          </Suspense>
          {children}
          <Toaster position="top-right" richColors theme="light" />
        </Theme>
      </body>
    </html>
  );
}
