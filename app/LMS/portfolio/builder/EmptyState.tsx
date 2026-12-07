"use client";

import styles from "./EmptyState.module.css";

type EmptyStateProps = {
  onStart?: () => void;
};

export function EmptyState({ onStart }: EmptyStateProps) {
  return (
    <div className={styles.emptyState} role="status">
      <span className={styles.mark} aria-hidden="true">
        +
      </span>
      <h2>Welcome! Your portfolio is empty.</h2>
      <p>
        Add your profile, choose your best work, pick a theme, and share how
        people can reach you.
      </p>
      {onStart && (
        <button type="button" onClick={onStart}>
          Start with your profile
        </button>
      )}
    </div>
  );
}

export default EmptyState;
