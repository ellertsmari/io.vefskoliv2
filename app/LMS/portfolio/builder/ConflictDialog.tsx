"use client";

import { useEffect } from "react";
import type { LocalDraft } from "types/portfolioTypes";
import styles from "./ConflictDialog.module.css";

type ConflictDialogProps = {
  open: boolean;
  localDraft: LocalDraft;
  remoteVersion: LocalDraft;
  onResolve: (choice: "keep-local" | "use-remote") => void;
  onCancel?: () => void;
};

export default function ConflictDialog({
  open,
  localDraft,
  remoteVersion,
  onResolve,
  onCancel,
}: ConflictDialogProps) {
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && onCancel) onCancel();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onCancel]);

  if (!open) return null;

  const getVersionSummary = (draft: LocalDraft) => {
    const { profile, projects } = draft.content;
    return {
      name: profile.name || "(No name yet)",
      projects: projects.length,
      lastEdit: new Date(
        draft.savedAt || draft.basedOn || Date.now()
      ).toLocaleString(),
    };
  };

  const local = getVersionSummary(localDraft);
  const remote = getVersionSummary(remoteVersion);

  return (
    <div className={styles.overlay} role="presentation">
      <div
        className={styles.dialog}
        role="dialog"
        aria-labelledby="conflict-title"
        aria-modal="true"
      >
        <h2 id="conflict-title" className={styles.title}>
          Portfolio Conflict Detected
        </h2>

        <p className={styles.explanation}>
          Your portfolio has been modified in another location. Please choose
          which version to keep.
        </p>

        <div className={styles.comparison}>
          <div className={styles.version}>
            <h3>Your Current Draft</h3>
            <dl>
              <dt>Name:</dt>
              <dd>{local.name}</dd>
              <dt>Projects:</dt>
              <dd>{local.projects}</dd>
              <dt>Last edited:</dt>
              <dd>{local.lastEdit}</dd>
            </dl>
          </div>

          <div className={styles.separator} aria-hidden="true">
            or
          </div>

          <div className={styles.version}>
            <h3>Latest Published Version</h3>
            <dl>
              <dt>Name:</dt>
              <dd>{remote.name}</dd>
              <dt>Projects:</dt>
              <dd>{remote.projects}</dd>
              <dt>Last updated:</dt>
              <dd>{remote.lastEdit}</dd>
            </dl>
          </div>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            onClick={() => onResolve("keep-local")}
            className={styles.primaryButton}
          >
            Keep My Draft
          </button>
          <button
            type="button"
            onClick={() => onResolve("use-remote")}
            className={styles.secondaryButton}
          >
            Use Latest Published
          </button>
        </div>

        <p className={styles.warning}>
          ⚠️ Choosing to keep your draft may overwrite the published version
          when you publish.
        </p>
      </div>
    </div>
  );
}
