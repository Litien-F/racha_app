"use client";

import { useEffect, useSyncExternalStore } from "react";
import { OptionList } from "@/components/ui/OptionList";
import { THEMES, isTheme, normalizeTheme, type ThemeId } from "@/components/theme/themes";
import styles from "./ThemeSwitcher.module.css";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readTheme(): ThemeId {
  const stored = window.localStorage.getItem("racha-theme");
  const theme = normalizeTheme(stored);
  if (stored !== theme) {
    window.localStorage.setItem("racha-theme", theme);
  }
  return theme;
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
        ariaLabel="Tema visual"
        value={theme}
        options={THEMES.map((item) => ({ value: item.id, label: item.label }))}
        onChange={onChange}
      />
    </div>
  );
}
