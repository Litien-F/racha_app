"use client";

import { useEffect } from "react";
import { normalizeTheme } from "@/components/theme/themes";
import styles from "./ThemeBackground.module.css";

export function ThemeBackground() {
  useEffect(() => {
    const stored = window.localStorage.getItem("racha-theme");
    const theme = normalizeTheme(stored);
    if (stored !== theme) {
      window.localStorage.setItem("racha-theme", theme);
    }
    document.documentElement.dataset.theme = theme;
  }, []);

  return (
    <div className={styles.stadium} aria-hidden="true">
      <div className={styles.photo} />
      <div className={styles.vignette} />
    </div>
  );
}
