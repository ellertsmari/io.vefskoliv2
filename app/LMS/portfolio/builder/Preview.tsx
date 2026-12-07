"use client";

import { useState } from "react";
import { PortfolioView } from "app/components/portfolio/view/PortfolioView";
import { mockPublicPortfolio } from "utils/portfolio/mockPortfolio";
import type { LocalDraft, PublicPortfolio } from "types/portfolioTypes";
import styles from "./Preview.module.css";
import EmptyState from "./EmptyState";


type PreviewProps = {
  draft: LocalDraft;
  reorderProject?: (draggedId: string, targetId: string) => void;
  onStart?: () => void;
};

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

export default function Preview({
  draft,
  reorderProject,
  onStart,
}: PreviewProps) {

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
          <button
            type="button"
            aria-pressed={device === "desktop"}
            onClick={() => setDevice("desktop")}
          >
            Desktop
          </button>
          <button
            type="button"
            aria-pressed={device === "mobile"}
            onClick={() => setDevice("mobile")}
          >
            Mobile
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


      <div className={styles.themeBar} aria-label="Preview theme options">
        <span>Theme</span>
        <div className={styles.themeButtons}>
          {(["minimal","editorial", "studio"] as const).map((theme) => (
            <button
              type="button"
              key={theme}
              disabled
              className={draft.content.theme === theme ? styles.selectedTheme : undefined}
              aria-label={`${draft.content.theme === theme ? "Selected " : ""}${theme.charAt(0).toUpperCase() + theme.slice(1)}`}
            >
              {theme.charAt(0).toUpperCase() + theme.slice(1)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

