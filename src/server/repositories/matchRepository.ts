import { ObjectId } from "mongodb";
import { periodStart, sortRanking, type RankingPeriod, type RankingRow } from "@/domain/ranking";
import { COLLECTIONS } from "@/server/db/collections";
import { getDb } from "@/server/db/mongo";
import { AppError } from "@/server/http/errors";
import { listPlayersByRacha } from "@/server/repositories/playerRepository";
import { parseObjectId } from "@/server/security/objectId";
import type { CreateMatchInput } from "@/server/validation/match";

export async function createMatch(rachaId: string, input: CreateMatchInput): Promise<void> {
  const players = await listPlayersByRacha(rachaId);
  const allowed = new Set(players.map((player) => player.id));
  const goals = input.goals.filter((item) => item.goals > 0);

  for (const item of input.goals) {
    if (!allowed.has(item.playerId)) {
      throw new AppError("Jogador inválido neste racha.", 400);
    }
  }

  if (!goals.length) {
    throw new AppError("Informe ao menos um gol para lançar a partida.", 400);
  }

  const db = await getDb();
  await db.collection(COLLECTIONS.matches).insertOne({
    rachaId: parseObjectId(rachaId, "Racha"),
    playedAt: new Date(`${input.playedAt}T12:00:00`),
    goals: goals.map((item) => ({
      playerId: parseObjectId(item.playerId, "Jogador"),
      goals: item.goals,
    })),
    createdAt: new Date(),
  });
}

export async function rankingForRacha(rachaId: string, period: RankingPeriod): Promise<RankingRow[]> {
  const players = await listPlayersByRacha(rachaId);
  const db = await getDb();
  const matches = await db
    .collection(COLLECTIONS.matches)
    .find({
      rachaId: parseObjectId(rachaId, "Racha"),
      playedAt: { $gte: periodStart(period) },
    })
    .toArray();

  const totals = new Map<string, number>();
  for (const match of matches) {
    const goals = Array.isArray(match.goals) ? match.goals : [];
    for (const item of goals) {
      const playerId = item.playerId instanceof ObjectId ? item.playerId.toHexString() : "";
      const count = typeof item.goals === "number" ? item.goals : 0;
      if (!playerId || count <= 0) continue;
      totals.set(playerId, (totals.get(playerId) || 0) + count);
    }
  }

  return sortRanking(
    players.map((player) => ({
      playerId: player.id,
      name: player.name,
      position: player.position,
      goals: totals.get(player.id) || 0,
    })),
  );
}
