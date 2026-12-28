import Link from "next/link";
import { notFound } from "next/navigation";
import { AppBanner } from "@/components/layout/AppBanner";
import { FriendlyPanel } from "@/components/friendly/FriendlyPanel";
import { PlayersPanel } from "@/components/player/PlayersPanel";
import { RankingPanel } from "@/components/ranking/RankingPanel";
import { RachaShell } from "@/components/racha/RachaShell";
import { TeamsPanel } from "@/components/teams/TeamsPanel";
import { VideosPanel } from "@/components/videos/VideosPanel";
import type { Player } from "@/domain/player";
import type { Racha } from "@/domain/racha";
import { parseRankingPeriod, type RankingPeriod, type RankingRow } from "@/domain/ranking";
import { parseRachaTab } from "@/domain/tabs";
import { parseVideoDate, type Video } from "@/domain/video";
import { AppError } from "@/server/http/errors";
import { goalsForRachaOnDate, listMatchDatesByRacha, rankingForRacha } from "@/server/repositories/matchRepository";
import { listPlayersByRacha } from "@/server/repositories/playerRepository";
import { listVideosByRacha } from "@/server/repositories/videoRepository";
import { findRachaById } from "@/server/repositories/rachaRepository";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

async function loadRachaScreen(
  id: string,
  period: RankingPeriod,
  videoDate: string,
): Promise<{
  racha: Racha | null;
  players: Player[];
  ranking: RankingRow[];
  videos: Video[];
  dayGoals: RankingRow[];
  matchDates: string[];
  error?: string;
}> {
  try {
    const racha = await findRachaById(id);
    if (!racha) {
      return { racha: null, players: [], ranking: [], videos: [], dayGoals: [], matchDates: [] };
    }
    const players = await listPlayersByRacha(id);
    const ranking = await rankingForRacha(id, period);
    const videos = await listVideosByRacha(id);
    const dayGoals = await goalsForRachaOnDate(id, videoDate);
    const matchDates = await listMatchDatesByRacha(id);
    return { racha, players, ranking, videos, dayGoals, matchDates };
  } catch (error) {
    const message = error instanceof AppError ? error.message : "Não foi possível abrir este racha.";
    return { racha: null, players: [], ranking: [], videos: [], dayGoals: [], matchDates: [], error: message };
  }
}

export default async function RachaHomePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; period?: string; date?: string }>;
}) {
  const { id } = await params;
  const { tab: tabParam, period: periodParam, date: dateParam } = await searchParams;
  const tab = parseRachaTab(tabParam);
  const period = parseRankingPeriod(periodParam);
  const videoDate = parseVideoDate(dateParam);
  const { racha, players, ranking, videos, dayGoals, matchDates, error } = await loadRachaScreen(id, period, videoDate);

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
        {tab === "ranking" ? (
          <RankingPanel rachaId={racha.id} period={period} rows={ranking} players={players} />
        ) : tab === "jogadores" ? (
          <PlayersPanel rachaId={racha.id} players={players} />
        ) : tab === "times" ? (
          <TeamsPanel racha={racha} players={players} />
        ) : tab === "amistosos" ? (
          <FriendlyPanel racha={racha} players={players} />
        ) : (
          <VideosPanel
            rachaId={racha.id}
            videos={videos}
            selectedDate={videoDate}
            dayGoals={dayGoals}
            matchDates={matchDates}
          />
        )}
      </RachaShell>
    </>
  );
}
