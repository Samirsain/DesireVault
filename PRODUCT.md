# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Adult viewers (18+) who buy single private video releases. Mostly in India, paying in INR through UPI or Razorpay; international buyers paying in USD matter too. They usually arrive from a shared link or an ad, often on a phone, and want to preview a release, pay, and watch without creating an account.

## Product Purpose

DesireVault sells individual premium video releases. Every release has its own landing page at `/watch/[slug]` with a preview, a price, an age gate when the release is restricted, a checkout, and protected streaming once payment is verified. The home page is the catalog of every enabled release. Success means a visitor moves from catalog to release page to a paid unlock.

## Positioning

- No account and instant access: pay once per release and watch right away.
- Privacy and discretion: protected, server-signed streaming and a checkout that leaves no profile behind.
- Premium production: 4K and Full HD releases, not amateur uploads.
- Low price per release: single-video unlocks with launch discounts.

## Operating Context

- Admin Studio (`/admin`) handles uploads, video settings, site settings (brand name, colors, headline, promo banner, footer, support email) and analytics.
- Site settings are editable at runtime, so headline, description, promo banner and brand colors come from the database and the design must not hard-code them.
- Analytics events cover PAGE_VIEW, PREVIEW_PLAY, BUY_NOW_CLICK, CHECKOUT_OPEN, AGE_VERIFIED, AGE_REJECTED and UNLOCK_STREAM.

## Capabilities and Constraints

- Restricted (18+) releases never show their real thumbnail in public: the catalog shows the safe teaser image or a protected placeholder.
- Age verification modes are DOB attestation or a strict DOB+ID hook.
- Currencies are INR and USD. Prices are stored in minor units (paise or cents).
- Quality tiers are HD, FULL_HD and 4K.
- Payment gateway is SANDBOX or RAZORPAY.
- Stack: Next.js 16, React 19, Astryx design system, Tailwind 4, framer-motion and Prisma (SQLite).
- Open: whether content comes from one in-house studio or from several creators. Copy must not claim either.

## Brand Commitments

- Name: DesireVault.
- Logo: a serif "D" with a keyhole and a crimson "V" (`public/brand/logo-full.png`, `logo-mark.png`, `logo-app.png`, `brand-sheet.png`). The brand sheet shows ivory on near-black with crimson.
- Default brand colors (admin-editable): primary #9E2248, accent #C83A65.

## Evidence on Hand

- Two seeded demo releases: "Velvet Noir: The Midnight Studio Session" (4K) and "After Hours Vault: Private Director's Cut" (18+, Full HD).
- There are no real testimonials, buyer counts, reviews or press. Never fabricate them; social proof may only come from verified transactions.

## Product Principles

1. Discretion first: nothing restricted is visible before age verification, and nothing on the page should embarrass the visitor.
2. One clear path from browsing to unlock: price, quality and length are visible before the click.
3. Admin owns the words: render settings content faithfully rather than baking copy into the layout.
4. Earn trust with true facts (instant access, no account, protected streaming), never with invented numbers.

## Accessibility & Inclusion

The site is mostly used on mobile, so it needs readable contrast and must honor reduced motion. No product-specific standard has been set beyond that.
