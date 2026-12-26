import Link from "next/link";
import { notFound } from "next/navigation";
import { AppBanner } from "@/components/layout/AppBanner";
import { RachaShell } from "@/components/racha/RachaShell";
import type { Racha } from "@/domain/racha";
import { parseRachaTab } from "@/domain/tabs";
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

export default async function RachaHomePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab: tabParam } = await searchParams;
  const tab = parseRachaTab(tabParam);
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
      <RachaShell racha={racha} tab={tab} playerCount={0}>
        <p className={styles.muted}>Esta aba será preenchida com os dados do MongoDB.</p>
      </RachaShell>
    </>
  );
}
