"use client";

import styles from "./EmptyState.module.css";

export function EmptyState() {
  return (
    <div className={styles.emptyState} role="status">
      <h2>Welcome! Your portfolio is empty.</h2>
      <p>
        Add your profile, choose your best work, pick a theme, and share how
        people can reach you.
      </p>
    </div>
  );
}

export default EmptyState;
