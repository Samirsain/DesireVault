import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      brandName: "DesireVault",
      logoUrl: "/brand/logo-full.png",
      logoMarkUrl: "/brand/logo-mark.png",
      primaryColor: "#9E2248",
      secondaryColor: "#EDE8DF",
      accentColor: "#C83A65",
      defaultHeadline: "Unlock the Complete Experience",
      defaultDescription:
        "Get instant access to exclusive premium content. Watch in high quality and enjoy uninterrupted playback.",
      defaultCtaText: "UNLOCK FULL VIDEO NOW",
      globalPromoBanner: "LIMITED-TIME SPECIAL OFFER — INSTANT PRIVATE ACCESS",
      defaultPreviewSeconds: 6,
      socialProofEnabled: true,
      socialProofMode: "VERIFIED_OR_DEMO",
      socialProofIntervalSec: 14,
      currency: "INR",
    },
  });

  const velvetSize = fs.existsSync(
    path.join(process.cwd(), "storage/private/videos/demo-velvet-full.mp4")
  )
    ? fs.statSync(path.join(process.cwd(), "storage/private/videos/demo-velvet-full.mp4")).size
    : 0;

  const afterSize = fs.existsSync(
    path.join(process.cwd(), "storage/private/videos/demo-after-hours-full.mp4")
  )
    ? fs.statSync(path.join(process.cwd(), "storage/private/videos/demo-after-hours-full.mp4")).size
    : 0;

  await prisma.video.upsert({
    where: { slug: "velvet-noir-midnight-session" },
    update: {},
    create: {
      slug: "velvet-noir-midnight-session",
      title: "Velvet Noir: The Midnight Studio Session",
      eyebrow: "EXCLUSIVE PREMIUM CONTENT",
      headline: "Unlock the Complete Uncut 4K Session",
      description:
        "Get instant access to exclusive premium content. Watch in crystal-clear 4K Ultra HD and enjoy uninterrupted private playback with zero account registration.",
      ctaText: "UNLOCK FULL VIDEO NOW",
      promoBanner: "LIMITED-TIME LAUNCH OFFER — SAVE 50% TODAY",
      originalPricePaise: 99900,
      discountedPricePaise: 49900,
      currency: "INR",
      durationSeconds: 15,
      quality: "4K",
      category: "Signature Originals",
      tags: JSON.stringify(["4K Master", "Private Vault", "Uncut Edition"]),
      thumbnailKey: "thumbnails/demo-velvet-noir.png",
      previewClipKey: "previews/demo-velvet-preview.mp4",
      previewDurationSec: 6,
      fullVideoKey: "videos/demo-velvet-full.mp4",
      fullVideoMime: "video/mp4",
      fullVideoSizeBytes: velvetSize,
      isAdultRestricted: false,
      isEnabled: true,
    },
  });

  await prisma.video.upsert({
    where: { slug: "after-hours-vault-uncut" },
    update: {},
    create: {
      slug: "after-hours-vault-uncut",
      title: "After Hours Vault: Private Director's Cut",
      eyebrow: "18+ PRIVATE COLLECTION",
      headline: "Private Vault Access — Adults 18+ Only",
      description:
        "Protected behind verified age confirmation and server-signed streaming. Experience the full private edition immediately upon payment confirmation.",
      ctaText: "UNLOCK FULL VIDEO NOW",
      promoBanner: "VIP MEMBERS OFFER — INSTANT SECURE ACCESS",
      originalPricePaise: 149900,
      discountedPricePaise: 79900,
      currency: "INR",
      durationSeconds: 15,
      quality: "FULL_HD",
      category: "Private Vault 18+",
      tags: JSON.stringify(["18+ Verified", "Full HD", "Director Cut"]),
      thumbnailKey: "thumbnails/demo-after-hours.png",
      safeTeaserKey: "teasers/demo-after-hours-sfw.png",
      previewClipKey: "previews/demo-after-hours-preview.mp4",
      previewDurationSec: 6,
      fullVideoKey: "videos/demo-after-hours-full.mp4",
      fullVideoMime: "video/mp4",
      fullVideoSizeBytes: afterSize,
      isAdultRestricted: true,
      contentAdvisory:
        "NC-18 Mature Themes · Intended exclusively for verified adults aged 18 and above.",
      isEnabled: true,
    },
  });

  console.log("Seeded DesireVault showcase releases cleanly.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

