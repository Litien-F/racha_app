"use client";

import { useEffect, useSyncExternalStore } from "react";
import { OptionList } from "@/components/ui/OptionList";
import styles from "./ThemeSwitcher.module.css";

const THEMES = [
  { id: "stadium", label: "Stadium" },
  { id: "ceara", label: "Ceará" },
  { id: "fortaleza", label: "Fortaleza" },
  { id: "jesus", label: "JESUS" },
  { id: "aura", label: "AURA" },
] as const;

type ThemeId = (typeof THEMES)[number]["id"];

const listeners = new Set<() => void>();

function isTheme(value: string): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readTheme(): ThemeId {
  const stored = window.localStorage.getItem("racha-theme");
  return stored && isTheme(stored) ? stored : "stadium";
}

function emitTheme() {
  for (const listener of listeners) listener();
}

export function ThemeSwitcher() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "stadium" as const);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function onChange(value: string) {
    if (!isTheme(value)) return;
    window.localStorage.setItem("racha-theme", value);
    document.documentElement.dataset.theme = value;
    emitTheme();
  }

  return (
    <div className={styles.label}>
      <OptionList
        id="theme-switcher"
        label="Tema"
        ariaLabel="Tema visual"
        value={theme}
        options={THEMES.map((item) => ({ value: item.id, label: item.label }))}
        onChange={onChange}
      />
    </div>
  );
}
