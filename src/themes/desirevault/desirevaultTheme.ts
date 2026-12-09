import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const desirevaultTheme = defineTheme({
  name: "desirevault",
  extends: neutralTheme,
  color: {
    accent: ["#9E2248", "#C83A65"],
    neutralStyle: "warm",
    contrast: "standard",
  },
  typography: {
    body: {
      family: "var(--font-plus-jakarta)",
      fallbacks: "ui-sans-serif, system-ui, sans-serif",
    },
    heading: {
      family: "var(--font-playfair)",
      fallbacks: "ui-serif, Georgia, serif",
    },
    code: {
      family: "var(--font-geist-mono)",
      fallbacks: "ui-monospace, monospace",
    },
  },
  tokens: {
    "--color-background-body": ["#FAF7F5", "#070608"],
    "--color-background-surface": ["#FFFFFF", "#100C0F"],
    "--color-background-card": ["#FFFFFF", "#120D11"],
    "--color-background-popover": ["#FFFFFF", "#171115"],
    "--color-text-primary": ["#1A1417", "#F2EDE4"],
    "--color-text-secondary": ["#615459", "#A6999F"],
    "--color-border": ["rgba(26,20,23,0.10)", "rgba(237,232,223,0.12)"],
  },
  radius: { base: 8, multiplier: 1.25 },
});

export default desirevaultTheme;
