---
name: DesireVault
description: The Attar Counter. Each release is a sealed flacon presented in a crimson box on a perfumer's counter.
colors:
  board: "#821C3C"
  board-deep: "#5A132B"
  satin: "#330919"
  ink: "#2C0715"
  dip: "#9A2C4E"
  foil: "#D4B08C"
  blotter: "#F4F1EF"
  blotter-muted: "#E6C5C8"
typography:
  display:
    fontFamily: "Bodoni Moda, Didot, 'Bodoni 72', Georgia, serif"
    fontSize: "3rem"
    fontWeight: 400
    lineHeight: 1
  headline:
    fontFamily: "Bodoni Moda, Didot, 'Bodoni 72', Georgia, serif"
    fontSize: "2.25rem"
    fontWeight: 400
    lineHeight: 1.25
  title:
    fontFamily: "Bodoni Moda, Didot, 'Bodoni 72', Georgia, serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1.375
  body:
    fontFamily: "Jost, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Jost, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    letterSpacing: "0.22em"
rounded:
  none: "0px"
spacing:
  gutter: "16px"
  gutter-wide: "24px"
  section: "64px"
  section-wide: "96px"
components:
  button-primary:
    backgroundColor: "{colors.blotter}"
    textColor: "{colors.satin}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
  tester-strip:
    backgroundColor: "{colors.blotter}"
    textColor: "{colors.satin}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
  tester-strip-dipped:
    backgroundColor: "{colors.dip}"
    textColor: "{colors.blotter}"
  spec-slot:
    textColor: "{colors.blotter}"
    typography: "{typography.body}"
  spec-slot-term:
    textColor: "{colors.foil}"
    typography: "{typography.label}"
  release-row:
    textColor: "{colors.blotter}"
    typography: "{typography.title}"
    padding: "20px 12px"
  release-row-hover:
    textColor: "{colors.foil}"
---

# Design System: DesireVault

Scope: this system governs the public landing page (`/`), themed by the Astryx theme `attar` (`src/themes/attar/attarTheme.ts`) nested inside the page, with its Tailwind tokens in `src/app/globals.css`. The admin console and the `/watch/[slug]` pages still run the older daylight `desirevault` theme and are outside this system until they are migrated.

## Overview

**Creative North Star: "The Attar Counter"**

The site is a perfumer's counter. The newest release is a sealed flacon in an opened presentation box: a satin cover lifts off its still, the tray below holds the foil-stamped title, fixed spec slots and the unlock, and a paper tester strip pokes out of the tray. Beneath it the whole collection reads as the counter's price list, with each row ruled by a hairline.

Everything is made of box materials: rigid board drenched in the admin's brand crimson, near-black satin tray interiors, rose-brass foil for titles and hairline frames, and cool white blotter paper for the things you can pick up. Corners are square. Depth comes from the box itself (a lid shadow cast upward and a tray recess), not from floating cards. Motion is the box opening once on load, then paper and ink reacting to touch.

Every reveal, lift and slide uses the pour curve (`cubic-bezier(0.16, 1, 0.3, 1)`); colour and opacity changes use plain 300 to 500ms fades, and the glint eases out. Load choreography runs once: headline reveal (900ms, 80ms delay), description fade (800ms, 260ms), lid lift (1100ms, 420ms), still settle (2600ms, 420ms), tray pour (900ms, 800ms), edge strip slides out (800ms, 1350ms), title glint (1500ms, 1600ms). Scroll motion is CSS scroll-driven only: hairlines draw and stills develop; content never waits on scroll to become visible. Under reduced motion the cover, glint and pointer light are removed and every animation and transition is off.

The world refuses the dark streaming wall (full-bleed still, gradient, rows of thumbnails) and the cream-daylight luxury default.

**Key Characteristics:**
- Every crimson derives from the admin-editable `--brand-primary` and `--brand-accent`. Only foil and blotter are fixed.
- Bodoni Moda for anything stamped; Jost in spaced capitals for anything printed on a slot.
- Square corners everywhere; hairline foil rules instead of cards.
- The accent appears only on what moves.
- State is shown in material (paper dipping, foil brightening), not in badges.

## Colors

A monochrome crimson box in three depths, lit by one warm metal and one cool paper.

### Primary
- **Box Board** (board): the page ground. Brand primary mixed 82% with near-black in OKLab. Default value shown; it follows the admin's brand color.
- **Deep Board** (board-deep): the promo band, the price-list section and the footer. Brand primary mixed 55% with near-black.

### Secondary
- **Rose-Brass Foil** (foil): stamped release titles, spec-slot terms, category labels, hairline frames and rules (at 25 to 50% alpha), link underlines. Fixed, never derived from the brand.

### Tertiary
- **Dipped Accent** (dip): the colour that rises up a tester strip on hover or focus. Brand accent mixed 78% with near-black. It appears nowhere at rest.

### Neutral
- **Satin Lining** (satin): tray and lid interiors, the lifting cover, and the text colour on blotter paper. Brand primary mixed 30% with near-black.
- **Ink Well** (ink): behind stills and the sealed 18+ panel. Brand primary mixed 25% with near-black.
- **Blotter Paper** (blotter): body text, the primary button, the tester strip, the focus ring. At 75% alpha it carries supporting copy.
- **Muted Blotter** (blotter-muted): Astryx `secondary` text (descriptions), blotter mixed 78% with brand primary.

### Named Rules
**The Brand Drench Rule.** Every crimson is a `color-mix(in oklab, …)` of `--brand-primary` or `--brand-accent` with near-black. Never hard-code a crimson; the admin owns the hue.

**The Accent Moves Rule.** The dip colour appears only on an element in motion (the tester strip). Nothing at rest wears the accent.

## Typography

**Display Font:** Bodoni Moda (with Didot, Bodoni 72, Georgia)
**Body Font:** Jost (with ui-sans-serif, system-ui)
**Label Font:** Jost, uppercase, spaced

**Character:** A foil-stamped high-contrast Didone against a clean geometric sans set like a printed spec card. The serif is always regular weight; contrast comes from scale and from foil colour, never from bold.

### Hierarchy
- **Display** (400, 2.25rem rising to 3rem at md, line-height 1, balanced wrap): the site headline (h1) on the sleeve line.
- **Headline** (400, 1.875rem rising to 2.25rem, line-height 1.25): section titles and the lead release title, which is set in foil.
- **Title** (400, 1.25rem rising to 1.5rem, line-height 1.375): release names in the price list; foil on row hover.
- **Body** (Jost 400, 1rem; 0.875rem for supporting lines): descriptions, facts, footer. Terms copy caps at 65ch.
- **Label** (Jost 500, 0.75rem, 0.22em tracking, uppercase): spec-slot terms, nav items, categories, the promo band, strip text. Buttons use the same face at 600 weight and 0.18em.

### Named Rules
**The Stamp and Print Rule.** Bodoni is stamped (headings and titles only); Jost is printed (everything else). Never set body copy in Bodoni or headings in Jost.

**The Tabular Price Rule.** Runtime and price always use tabular numerals.

## Layout

A centred counter. The sleeve line and opened box sit in a 1024px column (max-w-5xl); the price list, facts and footer sit in a 1152px column (max-w-6xl). Horizontal gutter is 16px, widening to 24px from 640px. Sections breathe at 64px vertical padding, 96px from 768px.

At md and up the sleeve line and the tray each use a 12-column grid: headline 8 / description 4; tray title 5 / spec slots 4 / unlock 3. Below md everything stacks.

Spec slots are fixed: Quality, Runtime, Price, always in that order. In the tray they form three columns divided by foil rules on phones and a ruled vertical list at md. In price-list rows they collapse into a compact three-column strip.

The lead still is 16:9 on phones and 12:5 from md. The edge tester strip appears only at xl; below that an inline strip spans the tray.

## Elevation & Depth

Depth is physical box construction, not floating layers. Three shadows exist, each tied to one part of the box; nothing else casts a shadow.

### Shadow Vocabulary
- **Lid** (`box-shadow: 0 -1.5rem 3rem -1.5rem` black 55%): cast upward off the lid frame onto the board.
- **Tray** (`box-shadow: inset 0 1.5rem 2.5rem -1.5rem` black 70%, `0 2.5rem 4rem -2rem` black 60%): the tray's inner recess plus its drop onto the board.
- **Strip** (`box-shadow: 0 1rem 2rem -0.75rem` black 55%): the paper tester strip lifted off the tray.

### Named Rules
**The Box Owns the Shadow Rule.** A shadow belongs to a box part (lid, tray, strip). Rows, facts and nav are flat and separated by foil hairlines.

## Shapes

Square corners throughout (radius 0; the Astryx theme sets `radius.base` and `multiplier` to 0). Frames are 1px foil borders at 30 to 50% alpha; dividers are 1px foil hairlines at 25 to 40%. The only off-axis form is the edge tester strip, which hangs at a 6-degree tilt like a strip resting against a box.

## Components

### Buttons
- **Shape:** square (0).
- **Primary:** blotter paper ground with satin text, Jost 600 uppercase at 0.18em tracking, Astryx `lg` size. Used for the Unlock and the empty-state admin call.
- **Focus:** a 2px blotter outline offset 4px, shared by every interactive element.

### Spec Slots (signature)
Quality, Runtime and Price in fixed slots. Terms are foil labels; values are blotter body text with tabular numerals. A discounted original price follows the price, struck through at 0.75rem and 60% blotter.

### Presentation Box (signature)
A lid frame (satin, foil border open at the bottom, lid shadow) holding the lead still in an ink well with a foil outline, above a tray (satin, foil border, tray shadow) holding the foil title, spec slots and the unlock. On load a satin cover bearing the logo mark lifts off the still, the still settles from 1.12 scale and dimmed brightness, the tray contents pour in from the bottom, and one glint crosses the title. A soft blotter light follows the mouse pointer across the still.

### Tester Strip (signature)
The preview link as blotter paper. At rest only the bottom fifth is tinted in dip; on hover or focus the dip rises up the strip (700ms) and the label turns blotter after a 300ms delay. The edge variant also slides 12px outward and straightens from 6 to 3 degrees.

### Price-List Row
A full-width link row: still in a foil-framed ink well (112px to 192px wide, 16:9), Bodoni title, foil category label, one line of muted description, compact spec slots and a foil "Unlock" arrow label. Hover tints the row with satin at 40%, turns the title foil and the arrow label blotter, nudges the arrow 4px, and scales the still to 1.05. A foil hairline under each row draws in as it scrolls into view and the still develops from dark.

### Navigation
A 64px top bar ruled underneath in foil at 25%: logo tile and the brand name in Bodoni on the left, spaced-capital labels on the right. Links underline in foil with an 8px offset on hover.

## Do's and Don'ts

### Do:
- **Do** derive every crimson from `--brand-primary` or `--brand-accent` through `color-mix(in oklab, …)` with near-black.
- **Do** keep Quality, Runtime and Price in the same three slots, in that order, on every release.
- **Do** separate rows and facts with 1px foil hairlines, not containers.
- **Do** use the pour curve for anything that travels, lifts or reveals.
- **Do** give every interactive element the 2px blotter focus outline at 4px offset.
- **Do** show a sealed ink panel with the logo mark and a "Sealed · 18+" label when a restricted release has no safe teaser.

### Don't:
- **Don't** round corners, or use pills, cards or badges; state is shown in material.
- **Don't** put the dip accent on anything at rest.
- **Don't** add shadows outside the lid, tray and strip.
- **Don't** set the serif bold or set body text in Bodoni.
- **Don't** build the dark streaming wall (full-bleed still, gradient, rows of thumbnails) or fall back to the cream-daylight luxury look.
