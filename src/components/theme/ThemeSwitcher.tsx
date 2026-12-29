"use client";

import { useEffect, useSyncExternalStore } from "react";
import { OptionList } from "@/components/ui/OptionList";
import { THEMES, isTheme, readTheme, subscribeTheme, writeTheme } from "@/components/theme/themes";
import styles from "./ThemeSwitcher.module.css";

export function ThemeSwitcher() {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "stadium" as const);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function onChange(value: string) {
    if (!isTheme(value)) return;
    writeTheme(value);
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
