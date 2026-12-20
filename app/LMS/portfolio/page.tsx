"use client";
import { useDraft } from "./builder/useDraft";
import { useEffect, useState } from "react";
import {
  getPortfolioUser,
  type PortfolioUser,
} from "serverActions/portfolio/getPortfolioUser";
import styles from "./portfolio.module.css";
import TopBar from "./builder/TopBar";
import StepRail from "./builder/StepRail";
import SidePanel from "./builder/SidePanel";
import Preview from "./builder/Preview";
import { getCompletedSteps, type PortfolioStepId } from "./builder/steps";
import PublishDialog from "./publish/PublishDialog";

export default function PortfolioBuilderPage() {
  const [activeStep, setActiveStep] = useState<PortfolioStepId>("profile");
  const [focusNameRequest, setFocusNameRequest] = useState(0);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [user, setUser] = useState<PortfolioUser | null>(null);

  useEffect(() => {
    if (!focusNameRequest || activeStep !== "profile") return;
    document.getElementById("portfolio-profile-name")?.focus();
  }, [activeStep, focusNameRequest]);

  // The avatar in the top bar: the signed-in student's picture or initials.
  useEffect(() => {
    let active = true;
    getPortfolioUser()
      .then((result) => {
        if (active) setUser(result);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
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
    markThemeVisited,
    setAccentColor,
    updateTextStyle,
    addProject,
    updateProject,
    removeProject,
    updateContact,
    reorderProject,
    isPublishing,
    publishDraftResult,
    deletePublishedPortfolio,
    slug,
    setSlug,
    publishedSlug,
    hasUnpublishedChanges,
    visibility,
    setVisibility,
    notice,
  } = useDraft();

  const changeStep = (step: PortfolioStepId) => {
    setActiveStep(step);
    if (step === "theme") markThemeVisited();
  };

  const publicationStatus = !isLoaded
    ? "Checking portfolio..."
    : error
      ? "Status unavailable"
      : publishedSlug
        ? hasUnpublishedChanges ? "Unpublished changes" : "Published"
        : "Not published yet";

  return (
    <main className={styles.builder} aria-label="Portfolio Builder">
      <TopBar
        status={publicationStatus}
        onPublish={() => setPublishDialogOpen(true)}
        isPublishing={isPublishing}
        publishDisabled={!canPublish}
        user={user}
      />
      {notice && (
        <p className={styles.notice} role="status">
          {notice}
        </p>
      )}

      <div className={styles.workspace}>
        <StepRail activeStep={activeStep} onStepChange={changeStep} completedSteps={getCompletedSteps(draft)} />
        {isLoaded && !error && (
          <SidePanel
            activeStep={activeStep}
            draft={draft}
            setTheme={setTheme}
            setAccentColor={setAccentColor}
            updateTextStyle={updateTextStyle}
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
            onStepChange={changeStep}
            onPublish={() => setPublishDialogOpen(true)}
            publishDisabled={!canPublish || isPublishing}
          />
        )}

        {isLoaded && !error ? (
          <Preview
            draft={draft}
            setTheme={setTheme}
            reorderProject={reorderProject}
            onStart={() => {
              setActiveStep("profile");
              setFocusNameRequest((request) => request + 1);
            }}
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
        onDelete={deletePublishedPortfolio}
      />
    </main>
  );
}
