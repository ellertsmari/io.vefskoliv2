import type { CSSProperties } from "react";
import type {
  PortfolioNameFont,
  PortfolioTaglineFont,
  PortfolioTheme,
} from "types/portfolioTypes";

type ThemeColours = {
  background: string;
  text: string;
  /* Small labels: LOOKING FOR, dates, the location under the logo. */
  muted: string;
  /* The header line, tab outlines and the lines around the facts. */
  line: string;
  /* Project cards and skill cards. */
  surface: string;
  surfaceText: string;
  /* The empty photo box. */
  placeholder: string;
  /* The empty project image box; it sits on a card, so it differs from the card colour. */
  projectPlaceholder: string;
  activeTab: string;
  activeTabText: string;
  footer: string;
  footerText: string;
  badge: string;
  badgeText: string;
  /* The logo is a black image; Studio turns it white with a CSS filter. */
  logoFilter: string;
  /* The dot in the "Open for work" badge. */
  badgeDot: string;
  /* Thin lines between the facts. */
  divider: string;
};

type Theme = {
  label: string;
  description: string;
  colours: ThemeColours;
};

export const PORTFOLIO_THEMES: Record<PortfolioTheme, Theme> = {
  minimal: {
    label: "Minimal",
    description: "White, high contrast",
    colours: {
      background: "#ffffff",
      text: "#111111",
      muted: "#666666",
      line: "#111111",
      surface: "#ffffff",
      surfaceText: "#111111",
      placeholder: "#e9e9ee",
      projectPlaceholder: "#e9e9ee",
      activeTab: "#111111",
      activeTabText: "#ffffff",
      footer: "#000000",
      footerText: "#ffffff",
      badge: "#e6f6e9",
      badgeText: "#1e6b34",
      logoFilter: "none",
      badgeDot: "#2f9e44",
      divider: "#e6e6e6",
    },
  },
  editorial: {
    label: "Editorial",
    description: "Soft grey, lots of space",
    colours: {
      background: "#e7e7e4",
      text: "#1e1e1e",
      muted: "#6b6b69",
      line: "#1e1e1e",
      surface: "#ffffff",
      surfaceText: "#1e1e1e",
      placeholder: "#ffffff",
      projectPlaceholder: "#e7e7e4",
      activeTab: "#1e1e1e",
      activeTabText: "#ffffff",
      footer: "#f2f2ef",
      footerText: "#1e1e1e",
      badge: "#e6f6e9",
      badgeText: "#1e6b34",
      logoFilter: "none",
      badgeDot: "#2f9e44",
      divider: "#cfcfcb",
    },
  },
  studio: {
    label: "Studio",
    description: "Dark, warm white",
    colours: {
      background: "#19181B",
      text: "#fffaef",
      muted: "#a6a39c",
      line: "#bfbbb3",
      surface: "#fffaef",
      surfaceText: "#111111",
      placeholder: "#fffaef",
      projectPlaceholder: "#ebe5d8",
      activeTab: "#fffaef",
      activeTabText: "#111111",
      footer: "#fffaef",
      footerText: "#111111",
      badge: "#265B30",
      badgeText: "#ffffff",
      logoFilter: "invert(1)",
      badgeDot: "#ffffff",
      divider: "#3a3a38",
    },
  },
};

export const DEFAULT_ACCENT_COLOUR = "#e2552d";

export const themeVariables = (
  theme: PortfolioTheme,
  accentColour: string = DEFAULT_ACCENT_COLOUR
): CSSProperties => {
  /* An unknown theme (e.g. old data) falls back to Minimal, the default. */
  const { colours } = PORTFOLIO_THEMES[theme] ?? PORTFOLIO_THEMES.minimal;

  // React's CSSProperties type doesn't know CSS variables, hence the cast.
  return {
    "--portfolio-accent": accentColour || DEFAULT_ACCENT_COLOUR,
    "--portfolio-bg": colours.background,
    "--portfolio-text": colours.text,
    "--portfolio-muted": colours.muted,
    "--portfolio-line": colours.line,
    "--portfolio-surface": colours.surface,
    "--portfolio-surface-text": colours.surfaceText,
    "--portfolio-placeholder": colours.placeholder,
    "--portfolio-project-placeholder": colours.projectPlaceholder,
    "--portfolio-tab-active": colours.activeTab,
    "--portfolio-tab-active-text": colours.activeTabText,
    "--portfolio-footer": colours.footer,
    "--portfolio-footer-text": colours.footerText,
    "--portfolio-badge": colours.badge,
    "--portfolio-badge-text": colours.badgeText,
    "--portfolio-logo-filter": colours.logoFilter,
    "--portfolio-badge-dot": colours.badgeDot,
    "--portfolio-divider": colours.divider,
  } as CSSProperties;
};

/* The fonts a student can pick in the Theme step. The variables come from
   fonts.ts. italicFamily is a separate font file for the italic second line;
   the other fonts have their italic in the same family. */
export const PORTFOLIO_FONTS: Record<
  PortfolioNameFont | PortfolioTaglineFont,
  { label: string; family: string; italicFamily?: string }
> = {
  inter: { label: "Inter", family: "var(--portfolio-sans), sans-serif" },
  spaceGrotesk: {
    label: "Space Grotesk",
    family: "var(--portfolio-space-grotesk), sans-serif",
  },
  dmSerif: {
    label: "DM Serif Display",
    family: "var(--portfolio-serif), serif",
    italicFamily: "var(--portfolio-serif-italic), serif",
  },
  instrumentSerif: {
    label: "Instrument Serif",
    family: "var(--portfolio-instrument-serif), serif",
  },
  fraunces: { label: "Fraunces", family: "var(--portfolio-fraunces), serif" },
};

/* The two lists in the Theme step. The first one is the default. */
export const NAME_FONTS: PortfolioNameFont[] = ["inter", "spaceGrotesk", "fraunces"];
export const TAGLINE_FONTS: PortfolioTaglineFont[] = [
  "dmSerif",
  "instrumentSerif",
  "fraunces",
];
