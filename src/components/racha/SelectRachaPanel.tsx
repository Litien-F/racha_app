import Link from "next/link";
import type { Racha } from "@/domain/racha";
import styles from "./SelectRachaPanel.module.css";

type SelectRachaPanelProps = {
  rachas: Racha[];
  error?: string;
};

export function SelectRachaPanel({ rachas, error }: SelectRachaPanelProps) {
  return (
    <main className={styles.center}>
      <section className={styles.panel}>
        <div>
          <p className={styles.brand}>Nosso Racha</p>
          <h1>Selecione seu racha</h1>
          <p className={styles.muted}>Escolha um racha existente ou crie um novo.</p>
        </div>

        {error ? <p className={styles.error}>{error}</p> : null}

        {!error && rachas.length === 0 ? <p className={styles.muted}>Nenhum racha cadastrado ainda.</p> : null}

        {!error && rachas.length > 0 ? (
          <ul className={styles.list}>
            {rachas.map((racha) => (
              <li key={racha.id}>
                <Link href={`/rachas/${racha.id}`} className={styles.item}>
                  <b>{racha.name}</b>
                  <span className={styles.muted}>
                    {racha.format}x{racha.format}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}

        <div className={styles.actions}>
          <Link href="/rachas/novo" className={styles.primary}>
            Criar novo racha
          </Link>
        </div>
      </section>
    </main>
  );
}
