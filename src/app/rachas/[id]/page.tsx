import Link from "next/link";
import { notFound } from "next/navigation";
import { AppBanner } from "@/components/layout/AppBanner";
import type { Racha } from "@/domain/racha";
import { AppError } from "@/server/http/errors";
import { findRachaById } from "@/server/repositories/rachaRepository";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

async function loadRacha(id: string): Promise<{ racha: Racha | null; error?: string }> {
  try {
    return { racha: await findRachaById(id) };
  } catch (error) {
    const message = error instanceof AppError ? error.message : "Não foi possível abrir este racha.";
    return { racha: null, error: message };
  }
}

export default async function RachaHomePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { racha, error } = await loadRacha(id);

  if (error) {
    return (
      <>
        <AppBanner />
        <main className={styles.wrap}>
          <p className={styles.error}>{error}</p>
          <Link href="/">Voltar</Link>
        </main>
      </>
    );
  }

  if (!racha) {
    notFound();
  }

  return (
    <>
      <AppBanner />
      <main className={styles.wrap}>
        <header className={styles.topbar}>
          <span className={styles.brand}>Racha App</span>
          <Link href="/" className={styles.back}>
            Trocar racha
          </Link>
        </header>
        <h1>Bem-vindo ao racha {racha.name}</h1>
        <p className={styles.muted}>
          Formato {racha.format}x{racha.format}
        </p>
      </main>
    </>
  );
}
