"use client";

import { useState } from "react";
import { FiMonitor, FiSmartphone } from "react-icons/fi";
import { PortfolioView } from "app/components/portfolio/view/PortfolioView";
import { mockPublicPortfolio } from "utils/portfolio/mockPortfolio";
import type { LocalDraft, PortfolioTheme, PublicPortfolio } from "types/portfolioTypes";
import styles from "./Preview.module.css";
import EmptyState from "./EmptyState";


type PreviewProps = {
  draft: LocalDraft;
  setTheme: (theme: PortfolioTheme) => void;
  reorderProject?: (draggedId: string, targetId: string) => void;
  onStart?: () => void;
};

const THEMES = ["minimal", "editorial", "studio"] as const satisfies readonly PortfolioTheme[];

const isDraftEmpty = (draft: LocalDraft) => {
  const { profile, availability, projects, contact } = draft.content;

  return (
    !profile.name.trim() &&
    !profile.headline.trim() &&
    !profile.tagline.trim() &&
    !profile.about.trim() &&
    !profile.location.trim() &&
    profile.skills.length === 0 &&
    profile.languages.length === 0 &&
    !availability.openToInternships &&
    !availability.lookingFor.trim() &&
    projects.length === 0 &&
    !contact.email?.trim() &&
    !contact.linkedinUrl?.trim() &&
    !contact.githubUrl?.trim() &&
    !contact.cvUrl?.trim()
  );
};

export default function Preview({ draft, setTheme, onStart, reorderProject, }: PreviewProps) {

  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [showExample, setShowExample] = useState(false);
  // The example keeps the student's theme and accent, so a theme can be judged on a full page.
  const previewPortfolio: PublicPortfolio = showExample
    ? {
        content: {
          ...mockPublicPortfolio.content,
          theme: draft.content.theme,
          accentColor: draft.content.accentColor,
        },
      }
    : { content: draft.content };
  return (
    <section className={styles.preview} aria-label="Portfolio preview">
      <div className={styles.toolbar}>
        <div className={styles.previewLabel}>
          <span className={styles.dot} aria-hidden="true" />
          Portfolio preview
          {/* Not in the Figma toolbar: a quiet link, so the design stays the same. */}
          <button
            type="button"
            className={styles.exampleToggle}
            onClick={() => setShowExample((shown) => !shown)}
          >
            {showExample ? "Back to my draft" : "Show example"}
          </button>
        </div>
        <div className={styles.devices} role="group" aria-label="Preview device options">
          {/* Icons like the Figma toolbar; aria-label keeps the names for screen readers and tests. */}
          <button
            type="button"
            aria-pressed={device === "desktop"}
            aria-label="Desktop"
            title="Desktop"
            onClick={() => setDevice("desktop")}
          >
            <FiMonitor aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-pressed={device === "mobile"}
            aria-label="Mobile"
            title="Mobile"
            onClick={() => setDevice("mobile")}
          >
            <FiSmartphone aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className={styles.previewBody}>
        <div
          className={device === "mobile" ? styles.mobile : styles.desktop}
          data-device={device}
        >
          {!showExample && isDraftEmpty(draft) ? (
            <EmptyState onStart={onStart} />
          ) : (
            <PortfolioView
              portfolio={previewPortfolio}
              onReorderProjects={showExample ? undefined : reorderProject}
            />
          )}
        </div>
      </div>


      {/* A shortcut to the Theme step: switch themes while looking at the whole page. */}
      <div className={styles.themeBar}>
        <span id="preview-theme-label">Theme</span>
        <div className={styles.themeButtons} role="group" aria-labelledby="preview-theme-label">
          {THEMES.map((theme) => (
            <button
              type="button"
              key={theme}
              aria-pressed={draft.content.theme === theme}
              onClick={() => setTheme(theme)}
            >
              {theme.charAt(0).toUpperCase() + theme.slice(1)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

