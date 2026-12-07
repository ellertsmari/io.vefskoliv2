"use client";
import { useDraft } from "./builder/useDraft";
import { useState } from "react";
import styles from "./portfolio.module.css";
import TopBar from "./builder/TopBar";
import StepRail from "./builder/StepRail";
import SidePanel from "./builder/SidePanel";
import Preview from "./builder/Preview";
import type { PortfolioStepId } from "./builder/steps";
import PublishDialog from "./publish/PublishDialog";

export default function PortfolioBuilderPage() {
  const [activeStep, setActiveStep] = useState<PortfolioStepId>("profile");
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const siteOrigin =
    typeof window === "undefined" ? "" : window.location.origin;
  const { 
    draft,
    updateProfile,
    updateAvailability,
    isLoaded,
    canPublish,
    error,
    setTheme,
    setAccentColor,
    addProject,
    updateProject,
    removeProject,
    updateContact,
    reorderProject,
    isPublishing,
    publishDraftResult,
    slug,
    setSlug,
    publishedSlug,
    visibility,
    setVisibility,
  } = useDraft();

  const publicationStatus = !isLoaded
  ? "Checking portfolio..."
  : error
    ? "Status unavailable"
    : draft.basedOn
      ? "Published"
      : "Not published yet";

  return (
    <main className={styles.builder} aria-label="Portfolio Builder">
      <TopBar
        status={publicationStatus}
        onPublish={() => setPublishDialogOpen(true)}
        isPublishing={isPublishing}
        publishDisabled={!canPublish}
      />

      <div className={styles.workspace}>
        <StepRail activeStep={activeStep} onStepChange={setActiveStep} />
        {isLoaded && !error && (
          <SidePanel
            activeStep={activeStep}
            draft={draft}
            setTheme={setTheme}
            setAccentColor={setAccentColor}
            profile={draft.content.profile}
            availability={draft.content.availability}
            updateProfile={updateProfile}
            updateAvailability={updateAvailability}
            addProject={addProject}
            updateProject={updateProject}
            removeProject={removeProject}
            reorderProject={reorderProject}
            updateContact={updateContact}
            contactReady={isLoaded && !error}
          />
        )}

        {isLoaded && !error ? (
          <Preview
            draft={draft}
            reorderProject={reorderProject}
            onStart={() => setActiveStep("profile")}
          />
        ) : (
          <p role="status">{error || "Loading preview..."}</p>
        )}

      </div>

      <PublishDialog
        open={publishDialogOpen}
        slug={slug}
        onSlugChange={setSlug}
        publishedSlug={publishedSlug}
        visibility={visibility}
        onVisibilityChange={setVisibility}
        siteOrigin={siteOrigin}
        onClose={() => setPublishDialogOpen(false)}
        onPublish={publishDraftResult}
      />
    </main>
  );
}
