import {
  DM_Serif_Display,
  Fraunces,
  Instrument_Serif,
  Inter,
  Roboto_Mono,
  Space_Grotesk,
} from "next/font/google";

/* The monospace font from the portfolio design (tabs, buttons, small labels).
   Loaded only on portfolio pages, not across the whole LMS. */
export const portfolioMono = Roboto_Mono({
  subsets: ["latin"],
  variable: "--portfolio-mono",
});

/* The name and headline in the hero. */
export const portfolioSans = Inter({
  subsets: ["latin"],
  variable: "--portfolio-sans",
});

/* The tagline in the hero. */
export const portfolioSerif = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400", // this font only has one weight
  variable: "--portfolio-serif",
});

/* Extra fonts a student can pick in the Theme step, and the italic
   of DM Serif Display for the second line.
   preload: false means the browser only downloads a font when a portfolio
   actually uses it, so the other portfolios don't get slower. */
export const portfolioSerifItalic = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  variable: "--portfolio-serif-italic",
  preload: false,
});

export const portfolioInstrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400", // this font only has one weight
  style: ["normal", "italic"],
  variable: "--portfolio-instrument-serif",
  preload: false,
});

/* Only for the name, because it has no italic. */
export const portfolioSpaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--portfolio-space-grotesk",
  preload: false,
});

export const portfolioFraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--portfolio-fraunces",
  preload: false,
});

/* All the font variables, for the className of the portfolio page. */
export const portfolioFontVariables = [
  portfolioMono,
  portfolioSans,
  portfolioSerif,
  portfolioSerifItalic,
  portfolioInstrumentSerif,
  portfolioSpaceGrotesk,
  portfolioFraunces,
]
  .map((font) => font.variable)
  .join(" ");
