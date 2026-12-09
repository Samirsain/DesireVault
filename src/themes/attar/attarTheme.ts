import { defineTheme } from "@astryxdesign/core/theme";
import { desirevaultTheme } from "../desirevault/desirevaultTheme";

// The Attar Counter: the landing page's world. Every colour derives from the
// admin-editable --brand-primary / --brand-accent set in the root layout.
export const attarTheme = defineTheme({
  name: "attar",
  extends: desirevaultTheme,
  typography: {
    body: { family: "var(--font-jost)", fallbacks: "ui-sans-serif, system-ui, sans-serif" },
    heading: { family: "var(--font-bodoni)", fallbacks: "Didot, 'Bodoni 72', Georgia, serif" },
  },
  tokens: {
    "--color-background-body": "color-mix(in oklab, var(--brand-primary, #9E2248) 82%, #12030a)",
    "--color-text-primary": "#F4F1EF",
    "--color-text-secondary": "color-mix(in oklab, #F4F1EF 78%, var(--brand-primary, #9E2248))",
    "--color-border": "color-mix(in oklab, #C9A27E 45%, transparent)",
  },
  localTokens: {
    "--attar-board": "color-mix(in oklab, var(--brand-primary, #9E2248) 82%, #12030a)",
    "--attar-board-deep": "color-mix(in oklab, var(--brand-primary, #9E2248) 55%, #12030a)",
    "--attar-satin": "color-mix(in oklab, var(--brand-primary, #9E2248) 30%, #0d0207)",
    "--attar-foil": "#D4B08C",
    "--attar-blotter": "#F4F1EF",
    "--attar-ink": "color-mix(in oklab, var(--brand-primary, #9E2248) 25%, #0d0207)",
    "--attar-dip": "color-mix(in oklab, var(--brand-accent, #C83A65) 78%, #0d0207)",
  },
  radius: { base: 0, multiplier: 0 },
  components: {
    button: {
      base: {
        borderRadius: "0",
        textTransform: "uppercase",
        letterSpacing: "0.18em",
        fontWeight: "600",
      },
      "size:lg": {
        minHeight: "3.25rem",
        fontSize: "0.9375rem",
      },
      "variant:primary": {
        backgroundColor: "#F4F1EF",
        color: "color-mix(in oklab, var(--brand-primary, #9E2248) 30%, #0d0207)",
      },
    },
  },
});

export const colorModes = ["light"];
export default attarTheme;
