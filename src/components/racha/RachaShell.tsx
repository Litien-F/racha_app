import Link from "next/link";
import type { ReactNode } from "react";
import type { Racha } from "@/domain/racha";
import { RACHA_TABS, type RachaTabId } from "@/domain/tabs";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import styles from "./RachaShell.module.css";

type RachaShellProps = {
  racha: Racha;
  tab: RachaTabId;
  playerCount: number;
  children: ReactNode;
};

export function RachaShell({ racha, tab, playerCount, children }: RachaShellProps) {
  return (
    <div className={styles.wrap}>
      <header className={styles.topbar}>
        <span className={styles.brand}>Nosso Racha</span>
        <div className={styles.actions}>
          <ThemeSwitcher />
          <Link href="/" className={styles.back}>
            Trocar racha
          </Link>
        </div>
      </header>
      <div className={styles.welcome}>
        <h1>Bem-vindo ao racha {racha.name}</h1>
        <p className={styles.muted}>
          Formato {racha.format}x{racha.format} · {playerCount} jogadores cadastrados
        </p>
      </div>
      <div className={styles.tabs} role="tablist" aria-label="Seções do racha">
        {RACHA_TABS.map((item) => (
          <Link
            key={item.id}
            href={`/rachas/${racha.id}?tab=${item.id}`}
            className={styles.tab}
            role="tab"
            aria-selected={tab === item.id}
          >
            {item.label}
          </Link>
        ))}
      </div>
      <section role="tabpanel">{children}</section>
    </div>
  );
}
