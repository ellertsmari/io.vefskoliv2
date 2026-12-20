"use client";

import type { PortfolioProject } from "types/portfolioTypes";
import type { StudentGuideReturn } from "serverActions/portfolio/guideReturns";
import styles from "./ProjectsStep.module.css";

type Props = {
  submissions: StudentGuideReturn[];
  projects: PortfolioProject[];
  isLoading: boolean;
  error: string | null;
  onAdd: (returnId: string) => void;
};

function SubmissionRow({
  submission,
  canSelect,
  onAdd,
}: {
  submission: StudentGuideReturn;
  canSelect: boolean;
  onAdd: (returnId: string) => void;
}) {
  const metadata = [
    submission.guideTitle,
    submission.moduleNumber ? `Module ${submission.moduleNumber}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <li className={styles.submissionRow}>
      <div className={styles.submissionImage}>
        {submission.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- guide submissions may use externally hosted images
          <img src={submission.imageUrl} alt="" loading="lazy" />
        ) : (
          <span aria-hidden="true" />
        )}
      </div>

      <div className={styles.submissionInfo}>
        <span className={styles.submissionTitle}>{submission.projectName}</span>
        {metadata && <span className={styles.submissionMetadata}>{metadata}</span>}
      </div>

      <button
        type="button"
        className={styles.submissionToggle}
        aria-label={`Add ${submission.projectName} to portfolio`}
        disabled={!canSelect}
        onClick={() => onAdd(submission.id)}
      >
        +
      </button>
    </li>
  );
}

export default function SubmissionPicker({
  submissions,
  projects,
  isLoading,
  error,
  onAdd,
}: Props) {
  const selectedReturnIds = new Set(
    projects.flatMap((project) =>
      project.source === "guideReturn" ? [project.returnId] : []
    )
  );
  const availableSubmissions = submissions.filter(
    (submission) => !selectedReturnIds.has(submission.id)
  );
  const canSelect = projects.length < 6;

  return (
    <section
      className={styles.submissionPicker}
      aria-labelledby="submission-picker-title"
    >
      <div className={styles.submissionHeading}>
        <h2 id="submission-picker-title">Add a course submission</h2>
        <span aria-live="polite">{projects.length}/6 selected</span>
      </div>

      {isLoading && <p role="status">Loading your submissions…</p>}
      {error && <p role="alert">{error}</p>}
      {!isLoading && !error && submissions.length === 0 && (
        <p>You have no submitted guide projects yet.</p>
      )}
      {!isLoading &&
        !error &&
        submissions.length > 0 &&
        availableSubmissions.length === 0 && (
          <p>All your submitted projects are already in your portfolio.</p>
        )}

      <ul className={styles.submissionList} aria-label="Available guide submissions">
        {availableSubmissions.map((submission) => (
          <SubmissionRow
            key={submission.id}
            submission={submission}
            canSelect={canSelect}
            onAdd={onAdd}
          />
        ))}
      </ul>

      <p className={styles.submissionNote}>
        Added submissions appear in your project list, where you can reorder or
        remove them.
      </p>
    </section>
  );
}
