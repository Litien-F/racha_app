import { drawTeams, validateDrawnTeams, type PreviousDraw } from "@/domain/draw";
import { playerCardOverall, type Player } from "@/domain/player";
import type { Racha } from "@/domain/racha";
import { AppError } from "@/server/http/errors";
import { listPlayersByRacha } from "@/server/repositories/playerRepository";
import { findLastTeamDraw, saveTeamDraw, type StoredTeamDraw } from "@/server/repositories/teamDrawRepository";

export type TeamDrawView = {
  id: string;
  seed: number;
  createdAt: string;
  teams: Player[][];
  bench: Player[];
  goalkeepers: Player[];
  diff: number;
};

function fieldPlayers(players: Player[], excludedIds: string[]): Player[] {
  const excluded = new Set(excludedIds);
  return players.filter(
    (player) => player.confirmed && !excluded.has(player.id) && player.position !== "Goleiro",
  );
}

function goalkeepersOf(players: Player[], excludedIds: string[]): Player[] {
  const excluded = new Set(excludedIds);
  return players.filter(
    (player) => player.confirmed && !excluded.has(player.id) && player.position === "Goleiro",
  );
}

function mapStoredDraw(stored: StoredTeamDraw, players: Player[], excludedIds: string[]): TeamDrawView | null {
  const byId = new Map(players.map((player) => [player.id, player]));
  const excluded = new Set(excludedIds);
  const teams: Player[][] = [];

  for (const ids of stored.teams) {
    const team: Player[] = [];
    for (const id of ids) {
      const player = byId.get(id);
      if (!player || !player.confirmed || excluded.has(id) || player.position === "Goleiro") return null;
      team.push(player);
    }
    teams.push(team);
  }

  const used = new Set(stored.teams.flat());
  const field = fieldPlayers(players, excludedIds);
  const bench = field.filter((player) => !used.has(player.id));

  return {
    id: stored.id,
    seed: stored.seed,
    createdAt: stored.createdAt,
    teams,
    bench,
    goalkeepers: goalkeepersOf(players, excludedIds),
    diff: teams.length ? Math.max(...teams.map(teamOverallSum)) - Math.min(...teams.map(teamOverallSum)) : 0,
  };
}

function teamOverallSum(team: Player[]): number {
  return team.reduce((total, player) => total + playerCardOverall(player), 0);
}

export async function loadLastTeamDraw(racha: Racha, excludedIds: string[] = []): Promise<TeamDrawView | null> {
  const stored = await findLastTeamDraw(racha.id);
  if (!stored) return null;
  const players = await listPlayersByRacha(racha.id);
  return mapStoredDraw(stored, players, excludedIds);
}

export async function confirmTeamDraw(
  racha: Racha,
  excludedIds: string[],
): Promise<{ draw: TeamDrawView } | { reasons: string[] }> {
  const players = await listPlayersByRacha(racha.id);
  const allowed = new Set(players.map((player) => player.id));
  for (const id of excludedIds) {
    if (!allowed.has(id)) {
      throw new AppError("Jogador inválido neste racha.", 400);
    }
  }

  const field = fieldPlayers(players, excludedIds);
  const last = await findLastTeamDraw(racha.id);
  const previous: PreviousDraw | null = last ? { teams: last.teams } : null;
  const seed = (Date.now() % 1_000_000_000) + Math.floor(Math.random() * 10_000);
  const outcome = drawTeams(field, racha.format, seed, previous);

  if (!outcome.ok) {
    return { reasons: outcome.reasons };
  }

  const reasons = validateDrawnTeams({
    teams: outcome.teams,
    perTeam: racha.format,
    previous,
  });
  if (reasons.length) {
    return { reasons };
  }

  const stored = await saveTeamDraw({
    rachaId: racha.id,
    format: racha.format,
    seed: outcome.seed,
    teams: outcome.teams.map((team) => team.map((player) => player.id)),
    benchIds: outcome.bench.map((player) => player.id),
  });

  return {
    draw: {
      id: stored.id,
      seed: stored.seed,
      createdAt: stored.createdAt,
      teams: outcome.teams,
      bench: outcome.bench,
      goalkeepers: goalkeepersOf(players, excludedIds),
      diff: outcome.diff,
    },
  };
}
