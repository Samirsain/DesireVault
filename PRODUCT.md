# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Adult viewers (18+), mostly in India with some international visitors. They usually arrive on a phone from a shared link, want to watch a few free previews straight away, and decide whether to buy the full collection.

## Product Purpose

DesireVault is a preview showcase that sells one bundle of 25,000+ videos through Telegram. The homepage shows one featured video and four preview cards that play instantly, then a bundle offer whose button sends the visitor to the admin's Telegram link. Success means a visitor watches a preview and taps through to Telegram.

## Positioning

- Free previews first: the visitor can watch before deciding, with no sign-up.
- One large collection (the admin sets the displayed count, 25,000+ by default), bought and delivered on Telegram.
- Mobile-first: built for Android and iPhone before desktop.

## Operating Context

- Admin panel (`/admin`, email + password, rate-limited) manages videos (direct MP4, YouTube or Vimeo links), the featured video, the four homepage cards, display order, the bundle text, the Telegram link, and purchases.
- Telegram handles payment. The site never shows a fake payment screen or claims a payment was verified.
- Purchases are recorded by the admin after confirming payment; only verified ones appear in the live activity feed, with at most a city or region.
- An 18+ confirmation gate stands in front of every video.

## Capabilities and Constraints

- Stack: Next.js 16, React 19, Tailwind 4, Astryx (admin), Prisma on Supabase Postgres, deployed on Vercel (Seoul region, next to the database).
- Video files are never stored in the app; videos are external links. Thumbnails are links or uploads to Supabase Storage.
- Bundle title, description, benefits, count, button text and Telegram link are admin-owned and change without a deploy.
- Open: whether content comes from one studio or many creators. Copy must not claim either.

## Brand Commitments

- Name: DesireVault, with the serif "D" + keyhole "V" logo (`public/brand/`).
- Dark background (from the PRD).
- No gradients, and nothing that looks AI-generated or template-made (user, 2026-12-09).

## Evidence on Hand

- No real testimonials, buyer counts, reviews or press. The live activity feed shows only admin-verified purchases; never fabricate buyers, counts, locations or timers.
- Do not claim instant access or a one-time payment unless the business confirms it.

## Product Principles

1. Let the previews sell: video plays first, the pitch comes second.
2. Truth over hype: every number and claim on the page is real or admin-entered.
3. Discretion: no personal data in public, 18+ gate before any video.
4. Fast on a phone: thumbnails light, only the selected video loads.

## Accessibility & Inclusion

Mobile-first with comfortable touch targets, readable contrast on dark backgrounds, and reduced-motion support.
