import { pingMongo } from "@/server/db/mongo";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const mongo = await pingMongo();
  const message =
    mongo === "ok"
      ? "Base pronta. A próxima etapa é a tela Selecionar racha, lendo os dados do MongoDB."
      : "A base está pronta. Configure MONGODB_URI para ligar o banco. Nenhum dado fictício será exibido.";

  return (
    <>
      <div className={styles.banner}>Base da reestruturação. O protótipo de estudo continua em docs/prototypes.</div>
      <main className={styles.center}>
        <section className={styles.panel}>
          <h1>Racha App</h1>
          <p>{message}</p>
        </section>
      </main>
    </>
  );
}
