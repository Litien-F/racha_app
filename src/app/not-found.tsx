import Link from "next/link";
import { AppBanner } from "@/components/layout/AppBanner";
import styles from "@/components/racha/SelectRachaPanel.module.css";

export default function NotFound() {
  return (
    <>
      <AppBanner />
      <main className={styles.center}>
        <section className={styles.panel}>
          <h1>Racha não encontrado</h1>
          <p className={styles.muted}>Esse racha não existe ou o identificador é inválido.</p>
          <div className={styles.actions}>
            <Link href="/" className={styles.primary}>
              Voltar
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
