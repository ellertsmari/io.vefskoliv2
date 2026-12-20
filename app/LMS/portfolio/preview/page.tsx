"use client";

import { useDraft } from "../builder/useDraft";
import { useGuideReturnResolution } from "../builder/useGuideReturnResolution";
import { useShowcaseProjectResolution } from "../builder/useShowcaseProjectResolution";
import { PortfolioView } from "app/components/portfolio/view/PortfolioView";
import styles from "./preview.module.css";

export default function PortfolioPreviewPage() {
  const { draft, isLoaded, error, publishedSlug, hasUnpublishedChanges } =
    useDraft();
  const {
    resolvedReturns,
    status: resolutionStatus,
    error: resolutionError,
  } = useGuideReturnResolution(draft.content.projects);
  const {
    resolvedShowcaseProjects,
    status: showcaseResolutionStatus,
    error: showcaseResolutionError,
  } = useShowcaseProjectResolution(draft.content.projects);
  const hasShowcaseProjects = draft.content.projects.some(
    (project) => project.source === "groupShowcase"
  );

  if (!isLoaded) {
    return <p role="status">Loading preview…</p>;
  }
  if (error) {
    return <p role="alert">{error}</p>;
  }
  const previewNotice = !publishedSlug
    ? "Preview — only you can see this. Not published yet."
    : hasUnpublishedChanges
      ? "Preview — only you can see this. You have unpublished changes."
      : "Preview — only you can see this. This version is published.";

  return (
    <>
      <p className={styles.banner} role="note">
        {previewNotice}
      </p>
      {resolutionError && (
        <p className={styles.resolutionError} role="alert">
          {resolutionError}
        </p>
      )}
      {showcaseResolutionError && hasShowcaseProjects && (
        <p className={styles.resolutionError} role="alert">
          {showcaseResolutionError}
        </p>
      )}
      <PortfolioView
        portfolio={{
          content: draft.content,
          resolvedReturns,
          resolvedShowcaseProjects,
        }}
        guideReturnResolution={
          resolutionStatus === "loaded" ? undefined : resolutionStatus
        }
        showcaseProjectResolution={
          showcaseResolutionStatus === "loaded"
            ? undefined
            : showcaseResolutionStatus
        }
      />
    </>
  );
}