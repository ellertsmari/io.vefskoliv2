"use client";

import type {
  GroupShowcaseProjectOption,
  PortfolioProject,
} from "types/portfolioTypes";
import styles from "./ProjectsStep.module.css";

type Props = {
  teams: GroupShowcaseProjectOption[];
  projects: PortfolioProject[];
  isLoading: boolean;
  error: string | null;
  onAdd: (teamId: string) => void;
};

export default function ShowcaseProjectPicker({
  teams,
  projects,
  isLoading,
  error,
  onAdd,
}: Props) {
  const selectedTeamIds = new Set(
    projects.flatMap((project) =>
      project.source === "groupShowcase" ? [project.teamId] : []
    )
  );
  const availableTeams = teams.filter(
    (team) => !selectedTeamIds.has(team.teamId)
  );
  const canSelect = projects.length < 6;

  return (
    <section
      className={styles.submissionPicker}
      aria-labelledby="showcase-picker-title"
    >
      <div className={styles.submissionHeading}>
        <h2 id="showcase-picker-title">Add a group project</h2>
      </div>

      {isLoading && <p role="status">Loading your group projects…</p>}
      {error && <p role="alert">{error}</p>}
      {!isLoading && !error && teams.length === 0 && (
        <p>You have no group projects on the public showcase yet.</p>
      )}
      {!isLoading &&
        !error &&
        teams.length > 0 &&
        availableTeams.length === 0 && (
          <p>All your showcase group projects are already in your portfolio.</p>
        )}

      <ul
        className={styles.submissionList}
        aria-label="Available group projects"
      >
        {availableTeams.map((team) => (
          <li className={styles.submissionRow} key={team.teamId}>
            <div className={styles.submissionImage}>
              {team.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- showcase images may be externally hosted
                <img src={team.imageUrl} alt="" loading="lazy" />
              ) : (
                <span aria-hidden="true" />
              )}
            </div>
            <div className={styles.submissionInfo}>
              <span className={styles.submissionTitle}>{team.title}</span>
              <span className={styles.submissionMetadata}>
                GROUP PROJECT
                {team.memberNames.length > 0 &&
                  ` · ${team.memberNames.join(", ")}`}
              </span>
            </div>
            <button
              type="button"
              className={styles.submissionToggle}
              aria-label={`Add group project ${team.title} to portfolio`}
              disabled={!canSelect}
              onClick={() => onAdd(team.teamId)}
            >
              +
            </button>
          </li>
        ))}
      </ul>

      <p className={styles.submissionNote}>
        Only names already visible on the public showcase are shown.
      </p>
    </section>
  );
}
