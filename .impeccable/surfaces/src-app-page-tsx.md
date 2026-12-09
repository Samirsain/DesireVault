---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/components/home/CatalogShowcase.tsx"]
---

# Landing page (/) surface brief

Scope: home page at `/` (src/app/page.tsx → src/components/home/CatalogShowcase.tsx). Visitor mode: Persuade.

Audience and job: adult buyers in India and abroad, mostly on phones and often late at night, who arrive from a link. The job is to spotlight the newest release, then let the visitor browse the rest of the collection.
Action: Unlock (go to /watch/[slug]) or sample the preview.
Proof: only true facts (no account, instant access, protected streaming, quality tiers taken from real releases). No invented counts, timers or reviews.
Constraints: admin-owned copy (headline, description, promo banner, footer, terms, support email) and admin-owned brand colors; restricted thumbnails never public; light on phones. User rejects: cheap tube-site look, pushy sales tricks, cold/corporate, heavy on phones.

## Direction contract

THESIS: The vault is a perfumer's counter. Each release is a sealed flacon in its presentation box: the preview is the tester strip and the unlock is the bottle. It refuses the dark streaming wall (full-bleed still, gradient, rows of thumbnails) and the cream-daylight luxury default.

OWN-WORLD: Rigid box board drenched in the admin brand crimson (mixed deeper), satin tray interiors in near-black crimson, rose-brass foil for titles and hairline frames, cool-white paper blotter strips, and the accent only on what moves (the dipped strip, the unlock hover). Display type is Bodoni Moda, foil-stamped. Jost in spaced capitals sets spec slots and labels. Corners are square: no pills, no cards, no badges.

STORY: The visitor meets the newest release presented in an opened box and reads quality, runtime and price in fixed slots. They believe it is premium and private (no account, instant, protected), then press Unlock, try the tester strip, or browse the price list of the whole collection.

FIRST VIEWPORT: Board-crimson ground. A slim top bar holds the logo tile and brand name on the left, with "No account · Instant access" and a collection link on the right. A sleeve line comes next: the site headline (h1, Bodoni) with the description beside it. The opened box sits centred at about 920px: the lid holds the newest still at roughly 2.2:1 in a foil frame, tilted back. The satin tray below carries the foil-stamped release title, the Quality | Runtime | Price slots, and a blotter-white Unlock on the right. A tester strip pokes out of the tray's right edge. The price list's top edge shows below the fold.

FORM: The Attar Counter, assigned candidate 7 of 7 on my ordered list; seed:4ef3840406655af4. Raises: accent only on what moves (Rietveld); fixed spec slots (seven-segment); whole collection present under the spotlight (cathode); state shown in material, not badges (chromatophore); one image band with copy set tight (Posada). Signature: the box opens on load (lid swings from closed to its resting tilt while the tray contents rise like liquid, then one foil glint crosses the title). Tester strip hover/focus: the strip slides out as accent rises up the paper. Price-list rows rise into place as they enter view (CSS scroll-driven). Reduced motion: no rotation or travel, only brief opacity.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Unresolved: whether releases come from one studio or many creators (copy claims neither).
