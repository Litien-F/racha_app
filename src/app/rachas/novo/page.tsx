import Link from "next/link";
import { AppBanner } from "@/components/layout/AppBanner";
import styles from "@/components/racha/SelectRachaPanel.module.css";

export default function CreateRachaPlaceholderPage() {
  return (
    <>
      <AppBanner />
      <main className={styles.center}>
        <section className={styles.panel}>
          <div>
            <h1>Criar racha</h1>
            <p className={styles.muted}>Defina o nome e o formato. O racha será gravado no MongoDB.</p>
          </div>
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
