import styles from "./ThemeBackground.module.css";

export function ThemeBackground() {
  return (
    <div className={styles.stadium} aria-hidden="true">
      <div className={styles.photo} />
      <div className={styles.vignette} />
    </div>
  );
}
