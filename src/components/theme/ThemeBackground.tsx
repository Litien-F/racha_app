"use client";

import { useEffect } from "react";
import styles from "./ThemeBackground.module.css";

export function ThemeBackground() {
  useEffect(() => {
    const stored = window.localStorage.getItem("racha-theme");
    if (stored) {
      document.documentElement.dataset.theme = stored;
    }
  }, []);

  return (
    <div className={styles.stadium} aria-hidden="true">
      <div className={styles.photo} />
      <div className={styles.vignette} />
    </div>
  );
}
