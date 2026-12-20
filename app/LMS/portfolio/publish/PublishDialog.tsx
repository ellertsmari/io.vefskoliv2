"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import type { ActionResult } from "utils/errors";
import styles from "./PublishDialog.module.css";

type PublishDialogProps = {
  open: boolean;
  slug: string;
  onSlugChange: (slug: string) => void;
  publishedSlug: string | null;
  visibility: "public" | "hidden";
  onVisibilityChange: (visibility: "public" | "hidden") => void;
  siteOrigin: string;
  onClose: () => void;
  onDelete?: () => Promise<ActionResult>;
  onPublish: () => Promise<ActionResult<{ slug: string }>>;
};

export default function PublishDialog({
  open,
  slug,
  onSlugChange,
  publishedSlug,
  visibility,
  onVisibilityChange,
  siteOrigin,
  onClose,
  onPublish,
  onDelete,
}: PublishDialogProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [actionResult, setActionResult] =
    useState<ActionResult<{ slug: string }> | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [acknowledgedSlugChange, setAcknowledgedSlugChange] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle"
  );
  const copyTimer = useRef<number | null>(null);
  const cancelDeleteRef = useRef<HTMLButtonElement>(null);
  const deleteSuccessRef = useRef<HTMLParagraphElement>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const wasConfirmingDelete = useRef(false);

  useEffect(() => {
    if (!open) {
      wasConfirmingDelete.current = false;
      return;
    }
    if (confirmDelete) {
      cancelDeleteRef.current?.focus();
    } else if (deleted) {
      deleteSuccessRef.current?.focus();
    } else if (wasConfirmingDelete.current) {
      deleteButtonRef.current?.focus();
    }
    wasConfirmingDelete.current = confirmDelete;
  }, [open, confirmDelete, deleted]);

  const closeDialog = useCallback(() => {
    if (isPublishing) return;

    setConfirmDelete(false);
    setDeleted(false);
    setActionResult(null);
    setRequestError(null);
    setAcknowledgedSlugChange(false);
    setCopyState("idle");
    if (copyTimer.current !== null) {
      window.clearTimeout(copyTimer.current);
      copyTimer.current = null;
    }
    onClose();
  }, [isPublishing, onClose]);

  const slugChanged = publishedSlug !== null && slug !== publishedSlug;
  const publishedSlugAfterSave =
    actionResult?.success === true ? actionResult.data.slug : publishedSlug;
  const siteRoot = siteOrigin.replace(/\/+$/, "");
  const proposedUrl = `${siteRoot}/portfolio/${encodeURIComponent(slug)}`;
  const publishedUrl = publishedSlugAfterSave
    ? `${siteRoot}/portfolio/${encodeURIComponent(publishedSlugAfterSave)}`
    : null;
  const actionErrors =
    actionResult?.success === false
      ? Object.entries(actionResult.errors ?? {})
      : [];

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDialog();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, closeDialog]);

  useEffect(
    () => () => {
      if (copyTimer.current !== null) {
        window.clearTimeout(copyTimer.current);
      }
    },
    []
  );

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPublishing || confirmDelete || (slugChanged && !acknowledgedSlugChange)) return;
    setDeleted(false);

    setIsPublishing(true);
    setActionResult(null);
    setRequestError(null);

    try {
      setActionResult(await onPublish());
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : "Publishing failed."
      );
    } finally {
      setIsPublishing(false);
    }
  }

  async function handleDelete() {
    if (!onDelete || isPublishing) return;
    setIsPublishing(true);
    setRequestError(null);
    try {
      const result = await onDelete();
      if (!result.success) { setRequestError(result.message); return; }
      setActionResult(null);
      setConfirmDelete(false);
      setDeleted(true);
    } catch {
      setRequestError("Could not delete your portfolio.");
    } finally {
      setIsPublishing(false);
    }
  }

  async function handleCopyLink() {
    if (!publishedUrl) return;

    try {
      await navigator.clipboard.writeText(publishedUrl);
      setCopyState("copied");
      if (copyTimer.current !== null) {
        window.clearTimeout(copyTimer.current);
      }
      copyTimer.current = window.setTimeout(() => {
        setCopyState("idle");
      }, 2000);
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <div
      className={styles.overlay}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeDialog();
      }}
    >
      <section
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="publish-dialog-title"
      >
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>PORTFOLIO</p>
            <h2 className={styles.title} id="publish-dialog-title">
              Publish your portfolio
            </h2>
          </div>
          <button
            className={styles.closeButton}
            type="button"
            onClick={closeDialog}
            disabled={isPublishing}
            aria-label="Close publish dialog"
          >
            ×
          </button>
        </header>

        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.slugLabel} htmlFor="portfolio-slug">
            Portfolio address
          </label>
          <div className={styles.slugInput}>
            <span aria-hidden="true">/portfolio/</span>
            <input
              autoComplete="off"
              id="portfolio-slug"
              name="slug"
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              minLength={3}
              maxLength={60}
              required
              value={slug}
              onChange={(event) => {
                onSlugChange(event.target.value);
                setAcknowledgedSlugChange(false);
                setActionResult(null);
                setRequestError(null);
              }}
            />
          </div>
          <p className={styles.urlPreview}>{proposedUrl}</p>

          <label className={styles.visibilityLabel} htmlFor="portfolio-visibility">
            Visibility
          </label>
          <select
            className={styles.visibilitySelect}
            id="portfolio-visibility"
            name="visibility"
            value={visibility}
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (value === "public" || value === "hidden") {
                onVisibilityChange(value);
              }
            }}
          >
            <option value="public">Public</option>
            <option value="hidden">Hidden</option>
          </select>

          {slugChanged && (
            <div className={styles.warning} role="alert">
              <strong>Your current address will stop working.</strong>
              <p>
                Changing it from <span>{publishedSlug}</span> means the old
                address stops working and shared links will break.
              </p>
              <label className={styles.confirmChange}>
                <input
                  type="checkbox"
                  checked={acknowledgedSlugChange}
                  onChange={(event) =>
                    setAcknowledgedSlugChange(event.target.checked)
                  }
                />
                <span>I understand that changing the address breaks old links.</span>
              </label>
            </div>
          )}

          <p className={styles.domainNote}>
            After the course ends, your portfolio address will change to a
            Vercel domain.
          </p>

          {actionErrors.length > 0 && (
            <div className={styles.errors} role="alert">
              <strong>Please review these fields:</strong>
              <ul>
                {actionErrors.flatMap(([field, messages]) =>
                  messages.map((message, index) => (
                    <li key={`${field}-${index}`}>
                      {message}
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}
          {actionResult?.success === false && actionErrors.length === 0 && (
            <p className={styles.errors} role="alert">
              {actionResult.message}
            </p>
          )}
          {actionResult?.success === true && (
            <p className={styles.publishSuccess} role="status">
              <span className={styles.successCheck} aria-hidden="true">
                &#10003;
                {/* Confetti: 16 pieces fly out of the check mark (CSS only) */}
                <span className={styles.confetti}>
                  {Array.from({ length: 16 }, (_, index) => (
                    <i key={index} style={{ "--piece": index } as CSSProperties} />
                  ))}
                </span>
              </span>
              <span>
                {visibility === "public"
                  ? "Your portfolio is live!"
                  : "Your changes are saved. Your portfolio is hidden."}
              </span>
              {actionResult.message && ` ${actionResult.message}`}
            </p>
          )}
          {requestError && (
            <p className={styles.errors} role="alert">
              {requestError}
            </p>
          )}

          {publishedUrl && (
            <div className={styles.publishedLink}>
              <span className={styles.publishedLabel}>Published URL</span>
              <a href={publishedUrl}>{publishedUrl}</a>
              <div className={styles.copyRow}>
                <button
                  className={styles.secondaryButton}
                  type="button"
                  onClick={handleCopyLink}
                >
                  {copyState === "copied" ? "Copied!" : "Copy link"}
                </button>
                {copyState === "failed" && (
                  <span className={styles.copyError} role="status">
                    Could not copy. Select and copy the address above.
                  </span>
                )}
                {copyState === "copied" && (
                  <span className={styles.copyConfirmation} role="status">
                    Link copied.
                  </span>
                )}
              </div>
            </div>
          )}

          {deleted && (
            <p
              ref={deleteSuccessRef}
              className={styles.publishSuccess}
              role="status"
              tabIndex={-1}
            >
              Portfolio deleted. Your local draft is still saved.
            </p>
          )}
          {publishedUrl && onDelete && (
            <div className={styles.warning}>
              {confirmDelete ? (
                <>
                  <p>
                    This cannot be undone. Your published page will be removed,
                    but your local draft stays so you can publish again later.
                  </p>
                  <button
                    ref={cancelDeleteRef}
                    type="button"
                    className={styles.secondaryButton}
                    disabled={isPublishing}
                    onClick={() => {
                      setConfirmDelete(false);
                      setRequestError(null);
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={styles.destructiveButton}
                    disabled={isPublishing}
                    onClick={handleDelete}
                  >
                    Confirm deletion
                  </button>
                </>
              ) : (
                <button
                  ref={deleteButtonRef}
                  type="button"
                  className={styles.secondaryButton}
                  disabled={isPublishing}
                  onClick={() => setConfirmDelete(true)}
                >
                  Delete my portfolio
                </button>
              )}
            </div>
          )}
          <footer className={styles.footer}>
            <button
              className={styles.secondaryButton}
              type="button"
              onClick={closeDialog}
              disabled={isPublishing}
            >
              Close
            </button>
            <button
              className={styles.primaryButton}
              type="submit"
              disabled={
                isPublishing || confirmDelete ||
                (slugChanged && !acknowledgedSlugChange) ||
                slug.length === 0
              }
            >
              {isPublishing ? "Publishing…" : "Publish portfolio"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
