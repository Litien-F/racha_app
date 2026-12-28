import Link from "next/link";
import styles from "@/components/racha/SelectRachaPanel.module.css";

export default function NotFound() {
  return (
    <main className={styles.center}>
      <section className={styles.panel}>
        <p className={styles.brand}>Nosso Racha</p>
        <h1>Racha não encontrado</h1>
        <p className={styles.muted}>Esse racha não existe ou o identificador é inválido.</p>
        <div className={styles.actions}>
          <Link href="/" className={styles.primary}>
            Voltar
          </Link>
        </div>
      </section>
    </main>
  );
}
