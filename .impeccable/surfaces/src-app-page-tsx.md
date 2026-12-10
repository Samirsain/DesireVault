---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/components/home/Showcase.tsx"]
---

# Homepage (/) surface brief

Scope: public homepage `src/app/page.tsx` and `src/components/home/*`, including the 18+ gate. Visitor mode: Persuade.

Audience and job: adults (18+), mostly on phones in India, who arrive from a link. They watch free previews, then tap through to Telegram to buy the bundle.
Action: play a preview, then "GET {count} VIDEOS NOW" to the admin's Telegram link.
Proof: the previews themselves, and only admin-verified purchases in the live activity. No fake counts, timers or claims.
Constraints from the PRD and user: dark background; no gradients; must not look AI-generated or templated; featured 16:9 player with four cards (two columns on mobile, four on desktop); everything admin-editable; light on phones.

## Direction contract

THESIS: The homepage is a photographer's contact sheet. Every preview is a numbered frame on one strip of film; the frame you pick is printed big. It refuses the glowing dark-streaming template (neon accents, gradients, glass) and the generic thumbnail grid.

OWN-WORLD: Darkroom black ground (#0D0C0B) and a jet-black film strip with real sprocket holes. Frame numbers and durations are printed in film-edge amber (#E8B23A) in Geist Mono, which here means measurement, not costume. The print sits on matte cream paper (#EDE6D8) with a white border, and a white grease-pencil circle marks the frame being picked. Darkroom-red (#D8432B) is rationed to the buy button only. Archivo, condensed, sets the headings like film-box type. All fills are flat: no gradients, glows or blur.

STORY: The visitor meets the featured preview already playing as the big print. They see the other numbered frames on the strip, tap one to print it, then read the bundle "label" (count, what is included, Telegram) and tap the red button.

FIRST VIEWPORT: A slim top bar holds the logo, an amber "18+" and a "Get the bundle" link. The print (the 16:9 player on cream paper with its border) sits centred at about 1000px, with a caption under it: amber "FR 01" and the title. Below it, the black film strip holds four frames, each with its edge-printed number and duration, and the sprockets run top and bottom. On mobile the strip shows 2 by 2 frames and the whole set stays near the top.

FORM: The Darkroom Contact Sheet, assigned candidate 4 of my 7 (order: video library, late-night channel guide, single-screen cinema, darkroom contact sheet, hotel key card, painted film poster, Telegram chat); seed:94b55aa3003cd45e. Raises:
- Darkness at rest, only the playing frame lit (plankton).
- Red rationed to the one action (agit-train).
- A frame number identifies each video everywhere (football kit).
- States are honest and invert, with no glow (HyperCard).
- One line, the film strip, organises the page (curved crease).

Signature: hovering or focusing a frame draws a white grease-pencil circle around it; choosing it re-develops the print (cream paper fades to the image). Motion grammar: develop, never slide or glow. Reduced motion skips both.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Unresolved: whether content comes from one studio or many creators (copy claims neither).
