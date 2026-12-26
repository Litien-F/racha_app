"use client";

import { useEffect, useRef } from "react";
import styles from "./ThemeSwitcher.module.css";

const THEMES = [
  { id: "stadium", label: "Stadium" },
  { id: "ceara", label: "Ceará" },
  { id: "fortaleza", label: "Fortaleza" },
  { id: "jesus", label: "JESUS" },
  { id: "aura", label: "AURA" },
] as const;

type ThemeId = (typeof THEMES)[number]["id"];

function isTheme(value: string): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}

export function ThemeSwitcher() {
  const selectRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    const stored = window.localStorage.getItem("racha-theme");
    if (stored && isTheme(stored) && selectRef.current) {
      selectRef.current.value = stored;
      document.documentElement.dataset.theme = stored;
    }
  }, []);

  function onChange(value: string) {
    if (!isTheme(value)) return;
    document.documentElement.dataset.theme = value;
    window.localStorage.setItem("racha-theme", value);
  }

  return (
    <label className={styles.label}>
      Tema
      <select
        ref={selectRef}
        className={styles.select}
        aria-label="Tema visual"
        defaultValue="stadium"
        onChange={(event) => onChange(event.target.value)}
      >
        {THEMES.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
