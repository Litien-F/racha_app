import Link from "next/link";
import { notFound } from "next/navigation";
import { AppBanner } from "@/components/layout/AppBanner";
import { PlayersPanel } from "@/components/player/PlayersPanel";
import { RachaShell } from "@/components/racha/RachaShell";
import { FriendlyPanel } from "@/components/friendly/FriendlyPanel";
import { TeamsPanel } from "@/components/teams/TeamsPanel";
import type { Player } from "@/domain/player";
import type { Racha } from "@/domain/racha";
import { parseRachaTab } from "@/domain/tabs";
import { AppError } from "@/server/http/errors";
import { listPlayersByRacha } from "@/server/repositories/playerRepository";
import { findRachaById } from "@/server/repositories/rachaRepository";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

async function loadRachaScreen(id: string): Promise<{ racha: Racha | null; players: Player[]; error?: string }> {
  try {
    const racha = await findRachaById(id);
    if (!racha) {
      return { racha: null, players: [] };
    }
    const players = await listPlayersByRacha(id);
    return { racha, players };
  } catch (error) {
    const message = error instanceof AppError ? error.message : "Não foi possível abrir este racha.";
    return { racha: null, players: [], error: message };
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
  const { racha, players, error } = await loadRachaScreen(id);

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
      <RachaShell racha={racha} tab={tab} playerCount={players.length}>
        {tab === "jogadores" ? (
          <PlayersPanel rachaId={racha.id} players={players} />
        ) : tab === "times" ? (
          <TeamsPanel racha={racha} players={players} />
        ) : tab === "amistosos" ? (
          <FriendlyPanel racha={racha} players={players} />
        ) : (
          <p className={styles.muted}>Esta aba será preenchida com os dados do MongoDB.</p>
        )}
      </RachaShell>
    </>
  );
}
