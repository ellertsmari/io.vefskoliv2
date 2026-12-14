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
import ConflictDialog from "./builder/ConflictDialog";
import type { PortfolioStepId } from "./builder/steps";
import PublishDialog from "./publish/PublishDialog";

export default function PortfolioBuilderPage() {
  const [activeStep, setActiveStep] = useState<PortfolioStepId>("profile");
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [user, setUser] = useState<PortfolioUser | null>(null);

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
    conflictDetected,
    conflictRemoteVersion,
    resolveConflict,
  } = useDraft();

  const handleResolveConflict = (choice: "keep-local" | "use-remote") => {
    if (choice === "use-remote") {
      resolveConflict("remote");
    } else {
      resolveConflict("keep");
    }
  };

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
        user={user}
      />

      {/* Conflict resolution dialog (Issue 1 & 2) */}
      {conflictDetected && conflictRemoteVersion && (
        <ConflictDialog
          open={true}
          localDraft={draft}
          remoteVersion={conflictRemoteVersion}
          onResolve={handleResolveConflict}
        />
      )}

      <div className={styles.workspace} aria-disabled={conflictDetected}>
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
            onStepChange={setActiveStep}
            onPublish={() => setPublishDialogOpen(true)}
            publishDisabled={!canPublish || isPublishing}
          />
        )}

        {isLoaded && !error ? (
          <Preview
            draft={draft}
            setTheme={setTheme}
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
