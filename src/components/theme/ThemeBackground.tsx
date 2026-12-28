"use client";

import { useEffect, useSyncExternalStore } from "react";
import { THEME_SRC, readTheme, subscribeTheme } from "@/components/theme/themes";
import styles from "./ThemeBackground.module.css";

export function ThemeBackground() {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "stadium" as const);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <div className={styles.stadium} aria-hidden="true">
      {/* Fundo em tela cheia: o arquivo original evita o recorte e a recompressão do otimizador. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.photo} src={THEME_SRC[theme]} alt="" />
      <div className={styles.vignette} />
    </div>
  );
}
