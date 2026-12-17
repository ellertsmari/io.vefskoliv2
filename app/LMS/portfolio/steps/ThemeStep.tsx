"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type {
  LocalDraft,
  PortfolioNameFont,
  PortfolioNameStyle,
  PortfolioTaglineFont,
  PortfolioTaglineStyle,
  PortfolioTextStyle,
  PortfolioTheme,
} from "types/portfolioTypes";
import {
  DEFAULT_ACCENT_COLOUR,
  NAME_FONTS,
  PORTFOLIO_FONTS,
  TAGLINE_FONTS,
  PORTFOLIO_THEMES,
} from "app/components/portfolio/view/themes";
import styles from "./ThemeStep.module.css";

const themes: Array<{
  key: PortfolioTheme;
  label: string;
  description: string;
}> = [
  { key: "minimal", label: "Minimal", description: "White, high contrast" },
  { key: "editorial", label: "Editorial", description: "Soft grey" },
  { key: "studio", label: "Studio", description: "Dark, high contrast" },
];

const nameStyles: Array<{ key: PortfolioNameStyle; label: string }> = [
  { key: "outline", label: "Outline" },
  { key: "filled", label: "Filled" },
];

const taglineStyles: Array<{ key: PortfolioTaglineStyle; label: string }> = [
  { key: "regular", label: "Regular" },
  { key: "italic", label: "Italic" },
];


type ThemeStepProps = {
  draft: LocalDraft;
  setTheme: (theme: PortfolioTheme) => void;
  setAccentColor: (color: string) => void;
  updateTextStyle: (
    changes: Partial<PortfolioTextStyle>
  ) => void;
};

const HEX_COLOR_PATTERN = /^#[\da-fA-F]{6}$/;
const INITIAL_RECENT_COLORS = [
  DEFAULT_ACCENT_COLOUR,
  "#111111",
  "#6558eb",
  "#0d9c8e",
  "#f3a500",
  "#d94683",
];

type HsvColor = {
  hue: number;
  saturation: number;
  brightness: number;
};

function hexToHsv(hex: string): HsvColor {
  const red = parseInt(hex.slice(1, 3), 16) / 255;
  const green = parseInt(hex.slice(3, 5), 16) / 255;
  const blue = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;

  let hue = 0;
  if (delta !== 0) {
    if (max === red) hue = ((green - blue) / delta) % 6;
    else if (max === green) hue = (blue - red) / delta + 2;
    else hue = (red - green) / delta + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }

  return {
    hue,
    saturation: max === 0 ? 0 : (delta / max) * 100,
    brightness: max * 100,
  };
}

function hsvToHex({ hue, saturation, brightness }: HsvColor): string {
  const chroma = (brightness / 100) * (saturation / 100);
  const segment = hue / 60;
  const secondary = chroma * (1 - Math.abs((segment % 2) - 1));
  const [red, green, blue] =
    segment < 1
      ? [chroma, secondary, 0]
      : segment < 2
        ? [secondary, chroma, 0]
        : segment < 3
          ? [0, chroma, secondary]
          : segment < 4
            ? [0, secondary, chroma]
            : segment < 5
              ? [secondary, 0, chroma]
              : [chroma, 0, secondary];
  const offset = brightness / 100 - chroma;
  const toHex = (value: number) =>
    Math.round((value + offset) * 255)
      .toString(16)
      .padStart(2, "0");

  return `#${toHex(red)}${toHex(green)}${toHex(blue)}`;
}

function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((index) => {
    const channel = parseInt(hex.slice(index, index + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return (
    channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
  );
}

function contrastRatio(foreground: string, background: string): number {
  const foregroundLuminance = relativeLuminance(foreground);
  const backgroundLuminance = relativeLuminance(background);
  return (
    (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
    (Math.min(foregroundLuminance, backgroundLuminance) + 0.05)
  );
}

export default function ThemeStep({
  draft,
  setTheme,
  setAccentColor,
  updateTextStyle,
}: ThemeStepProps) {
  // Empty means today's look: outlined last name in Inter
  const nameStyle = draft.content.nameStyle ?? "outline";
  const nameFont = draft.content.nameFont ?? "inter";
  // Empty means today's look: upright DM Serif Display
  const taglineFont = draft.content.taglineFont ?? "dmSerif";
  const taglineStyle = draft.content.taglineStyle ?? "regular";
  const savedAccentColor = draft.content.accentColor;
  const accentColor =
    savedAccentColor && HEX_COLOR_PATTERN.test(savedAccentColor)
      ? savedAccentColor.toLowerCase()
      : DEFAULT_ACCENT_COLOUR;
  const [hexInput, setHexInput] = useState(accentColor);
  const [hsv, setHsv] = useState(() => hexToHsv(accentColor));
  const [pickerOpen, setPickerOpen] = useState(false);
  const [recentColors, setRecentColors] = useState(() =>
    [accentColor, ...INITIAL_RECENT_COLORS.filter((color) => color !== accentColor)].slice(0, 6)
  );
  const committedColorRef = useRef(accentColor);
  const pickerRef = useRef<HTMLDivElement>(null);
  const pickerTriggerRef = useRef<HTMLButtonElement>(null);
  const hexInputRef = useRef<HTMLInputElement>(null);

  const isValidHex = HEX_COLOR_PATTERN.test(hexInput);
  const whiteContrast = contrastRatio(accentColor, "#ffffff");
  const blackContrast = contrastRatio(accentColor, "#000000");
  const theme = PORTFOLIO_THEMES[draft.content.theme];
  const themeContrast = contrastRatio(accentColor, theme.colours.background);

  const commitColor = (color: string) => {
    const normalized = color.toLowerCase();
    committedColorRef.current = normalized;
    setHexInput(normalized);
    setHsv(hexToHsv(normalized));
    setAccentColor(normalized);
    setRecentColors((current) => [
      normalized,
      ...current.filter((recent) => recent !== normalized),
    ].slice(0, 6));
  };

  const updateFromHsv = (next: HsvColor) => {
    const bounded = {
      hue: Math.max(0, Math.min(360, next.hue)),
      saturation: Math.max(0, Math.min(100, next.saturation)),
      brightness: Math.max(0, Math.min(100, next.brightness)),
    };
    setHsv(bounded);
    commitColor(hsvToHex(bounded));
  };

  const updateHexInput = (color: string) => {
    setHexInput(color);
    if (HEX_COLOR_PATTERN.test(color)) {
      commitColor(color);
    }
  };

  const updateFromPointer = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;

    updateFromHsv({
      ...hsv,
      saturation: ((event.clientX - bounds.left) / bounds.width) * 100,
      brightness: (1 - (event.clientY - bounds.top) / bounds.height) * 100,
    });
  };

  const closePicker = useCallback((restoreFocus = false) => {
    if (!HEX_COLOR_PATTERN.test(hexInputRef.current?.value ?? "")) {
      setHexInput(committedColorRef.current);
    }
    setPickerOpen(false);
    if (restoreFocus) pickerTriggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!pickerOpen) return;
    hexInputRef.current?.focus();

    const handleClick = (event: MouseEvent) => {
      if (
        event.target instanceof Node &&
        !pickerRef.current?.contains(event.target)
      ) {
        closePicker();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closePicker(true);
    };

    document.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("click", handleClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [pickerOpen, closePicker]);

  return (
    <>
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Choose a theme</legend>
        <div className={styles.grid} role="radiogroup" aria-label="Portfolio theme">
          {themes.map((theme) => {
            const selected = draft.content.theme === theme.key;

            return (
              <label
                key={theme.key}
                className={`${styles.card} ${selected ? styles.selected : ""}`}
              >
                <input
                  className={styles.radio}
                  type="radio"
                  name="portfolio-theme"
                  value={theme.key}
                  checked={selected}
                  onChange={() => setTheme(theme.key)}
                />
                <span
                  className={`${styles.preview} ${styles[theme.key]}`}
                  aria-hidden="true"
                >
                  <span className={styles.previewFrame}>
                    <span className={styles.previewTitle} />
                    <span className={styles.previewContent}>
                      <span className={styles.previewText} />
                      <span className={styles.previewBlocks}>
                        <span />
                        <span />
                      </span>
                    </span>
                  </span>
                </span>
                <span className={styles.cardFooter}>
                  <span className={styles.cardInfo}>
                    <span>{theme.label}</span>
                    <span className={styles.description}>{theme.description}</span>
                  </span>
                  <span className={styles.check} aria-hidden="true">
                    {selected ? "✓" : ""}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className={styles.colorFieldset}>
        <legend className={styles.legend}>Accent color</legend>
        <p className={styles.colorDescription}>
          Your second line and CV button
        </p>
        <div className={styles.pickerAnchor} ref={pickerRef}>
          <button
            ref={pickerTriggerRef}
            type="button"
            className={styles.pickerTrigger}
            aria-label={`Accent colour picker, ${accentColor}`}
            aria-haspopup="dialog"
            aria-expanded={pickerOpen}
            onClick={() => (pickerOpen ? closePicker() : setPickerOpen(true))}
          >
            <span
              className={styles.triggerSwatch}
              style={{ backgroundColor: accentColor }}
              aria-hidden="true"
            />
            <span className={styles.triggerHex}>{accentColor.toUpperCase()}</span>
            <svg className={styles.chevron} viewBox="0 0 16 16" aria-hidden="true">
              <path d="m4 6 4 4 4-4" />
            </svg>
          </button>

          {pickerOpen && (
            <div
              className={styles.popover}
              role="dialog"
              aria-label="Accent colour picker"
            >
              <div className={styles.popoverHeader}>
                <h2>Accent colour</h2>
                <button
                  type="button"
                  className={styles.closeButton}
                  aria-label="Close colour picker"
                  onClick={() => closePicker(true)}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="m4 4 8 8m0-8-8 8" />
                  </svg>
                </button>
              </div>

              <button
                type="button"
                className={styles.spectrum}
                style={{ backgroundColor: `hsl(${hsv.hue}, 100%, 50%)` }}
                role="slider"
                aria-label="Saturation and brightness"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(hsv.saturation)}
                aria-valuetext={`Saturation ${Math.round(hsv.saturation)}%, brightness ${Math.round(hsv.brightness)}%`}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  updateFromPointer(event);
                }}
                onPointerMove={(event) => {
                  if (event.buttons > 0) updateFromPointer(event);
                }}
                onKeyDown={(event) => {
                  const step = event.shiftKey ? 10 : 2;
                  if (
                    event.key === "ArrowLeft" ||
                    event.key === "ArrowRight" ||
                    event.key === "ArrowUp" ||
                    event.key === "ArrowDown"
                  ) {
                    event.preventDefault();
                    updateFromHsv({
                      ...hsv,
                      saturation:
                        hsv.saturation +
                        (event.key === "ArrowLeft"
                          ? -step
                          : event.key === "ArrowRight"
                            ? step
                            : 0),
                      brightness:
                        hsv.brightness +
                        (event.key === "ArrowDown"
                          ? -step
                          : event.key === "ArrowUp"
                            ? step
                            : 0),
                    });
                  }
                }}
              >
                <span className={styles.spectrumWhite} aria-hidden="true" />
                <span className={styles.spectrumBlack} aria-hidden="true" />
                <span
                  className={styles.spectrumHandle}
                  style={{
                    left: `${hsv.saturation}%`,
                    top: `${100 - hsv.brightness}%`,
                  }}
                  aria-hidden="true"
                />
              </button>

              <label className={styles.hueLabel}>
                <span className={styles.visuallyHidden}>Hue</span>
                <input
                  className={styles.hueSlider}
                  type="range"
                  min="0"
                  max="360"
                  step="1"
                  value={hsv.hue}
                  aria-label="Hue"
                  onChange={(event) =>
                    updateFromHsv({ ...hsv, hue: Number(event.target.value) })
                  }
                />
              </label>

              <div className={styles.hexRow}>
                <span className={styles.hexType}>HEX⌄</span>
                <label className={styles.visuallyHidden} htmlFor="accent-color-hex">
                  Accent color HEX value
                </label>
                <input
                  ref={hexInputRef}
                  id="accent-color-hex"
                  className={styles.hexInput}
                  type="text"
                  aria-invalid={!isValidHex}
                  aria-describedby={
                    isValidHex
                      ? "accent-color-hint"
                      : "accent-color-hint accent-color-error"
                  }
                  value={hexInput}
                  onChange={(event) => updateHexInput(event.target.value)}
                  maxLength={7}
                  spellCheck={false}
                />
                <button
                  type="button"
                  className={styles.editHexButton}
                  aria-label="Edit HEX value"
                  onClick={() => hexInputRef.current?.focus()}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="m3 11.8.7-3L10.8 1.7a1.4 1.4 0 0 1 2 2l-7.1 7.1-2.7 1Z" />
                    <path d="m9.8 2.7 2 2" />
                  </svg>
                </button>
              </div>
              <p id="accent-color-hint" className={styles.visuallyHidden}>
                Enter a 6-digit HEX color, such as #E2552D.
              </p>
              {!isValidHex && (
                <p id="accent-color-error" className={styles.colorError} role="alert">
                  Use a valid 6-digit HEX color.
                </p>
              )}

              <div className={styles.recentColors}>
                <span>Recent</span>
                <div className={styles.recentSwatches}>
                  {recentColors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={styles.recentSwatch}
                      style={{ backgroundColor: color }}
                      aria-label={`Use ${color}`}
                      aria-pressed={accentColor === color}
                      onClick={() => commitColor(color)}
                    />
                  ))}
                </div>
              </div>

              <div className={styles.contrastChecks}>
                <p
                  className={`${styles.contrastNote} ${
                    whiteContrast >= 3 ? styles.contrastPass : styles.contrastFail
                  }`}
                >
                  <span aria-hidden="true" />
                  Accent on white {whiteContrast.toFixed(1)}:1 —{" "}
                  {whiteContrast >= 3
                    ? "OK for large text"
                    : "Needs stronger contrast for large text"}
                </p>
                <p
                  className={`${styles.contrastNote} ${
                    blackContrast >= 3 ? styles.contrastPass : styles.contrastFail
                  }`}
                >
                  <span aria-hidden="true" />
                  Accent on black {blackContrast.toFixed(1)}:1 —{" "}
                  {blackContrast >= 3
                    ? "OK for large text"
                    : "Needs stronger contrast for large text"}
                </p>
                <p
                  className={`${styles.contrastNote} ${
                    blackContrast >= 4.5
                      ? styles.contrastPass
                      : styles.contrastFail
                  }`}
                >
                  <span aria-hidden="true" />
                  Black text on accent {blackContrast.toFixed(1)}:1 —{" "}
                  {blackContrast >= 4.5
                    ? "OK for normal text"
                    : "Needs stronger contrast for normal text"}
                </p>
                <p
                  className={`${styles.contrastNote} ${
                    themeContrast >= 3
                      ? styles.contrastPass
                      : styles.contrastFail
                  }`}
                >
                  <span aria-hidden="true" />
                  Accent on {theme.label} background {themeContrast.toFixed(1)}
                  :1 —{" "}
                  {themeContrast >= 3
                    ? "OK for large text"
                    : "Needs stronger contrast for large text"}
                </p>
              </div>
            </div>
          )}
        </div>
      </fieldset>

      <fieldset className={styles.colorFieldset}>
        <legend className={styles.legend}>Name</legend>
        <div className={styles.segmented} role="group" aria-label="Last name style">
          {nameStyles.map((option) => (
            <button
              key={option.key}
              type="button"
              aria-pressed={nameStyle === option.key}
              onClick={() => updateTextStyle({ nameStyle: option.key })}
            >
              {option.label}
            </button>
          ))}
        </div>
        <label className={styles.selectField}>
          <span className={styles.visuallyHidden}>Name font</span>
          <select
            value={nameFont}
            onChange={(event) =>
              updateTextStyle({ nameFont: event.target.value as PortfolioNameFont })
            }
          >
            {NAME_FONTS.map((key) => (
              <option key={key} value={key}>
                {PORTFOLIO_FONTS[key].label}
              </option>
            ))}
          </select>
        </label>
      </fieldset>

      <fieldset className={styles.colorFieldset}>
        <legend className={styles.legend}>Second line</legend>
        <p className={styles.colorDescription}>
          Like &quot;Creative thinker.&quot; It uses your accent color.
        </p>
        <div className={styles.segmented} role="group" aria-label="Second line style">
          {taglineStyles.map((option) => (
            <button
              key={option.key}
              type="button"
              aria-pressed={taglineStyle === option.key}
              onClick={() => updateTextStyle({ taglineStyle: option.key })}
            >
              {option.label}
            </button>
          ))}
        </div>
        <label className={styles.selectField}>
          <span className={styles.visuallyHidden}>Second line font</span>
          <select
            value={taglineFont}
            onChange={(event) =>
              updateTextStyle({ taglineFont: event.target.value as PortfolioTaglineFont })
            }
          >
            {TAGLINE_FONTS.map((key) => (
              <option key={key} value={key}>
                {PORTFOLIO_FONTS[key].label}
              </option>
            ))}
          </select>
        </label>
      </fieldset>
    </>
  );
}
