import { playerCardOverall, type Player } from "@/domain/player";

export const REQUIRED_RATING_BANDS = [5, 4, 3] as const;
export const MAX_PLAYERS_FROM_PREVIOUS_TEAM = 2;
export const DRAW_ATTEMPTS = 80;

export type PreviousDraw = {
  teams: string[][];
};

export type DrawSuccess = {
  ok: true;
  teams: Player[][];
  bench: Player[];
  diff: number;
  seed: number;
};

export type DrawFailure = {
  ok: false;
  reasons: string[];
};

export type DrawOutcome = DrawSuccess | DrawFailure;

function rng(seed: number): () => number {
  let state = seed * 7919 + 13;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function teamSum(team: Player[]): number {
  return team.reduce((total, player) => total + playerCardOverall(player), 0);
}

export function minFieldPlayers(format: number): number {
  return format * 2;
}

export function playerRatingBand(player: Player): number {
  const overall = playerCardOverall(player);
  if (!Number.isFinite(overall)) return 1;
  return Math.min(5, Math.max(1, Math.round(overall)));
}

export function ratingBandLabel(band: number): string {
  if (band === 5) return "média 5 (overall 4,5 a 5)";
  if (band === 4) return "média 4 (overall 3,5 a 4,4)";
  if (band === 3) return "média 3 (overall 2,5 a 3,4)";
  return `média ${band}`;
}

function countBands(players: Player[]): Record<3 | 4 | 5, number> {
  const counts = { 3: 0, 4: 0, 5: 0 };
  for (const player of players) {
    const band = playerRatingBand(player);
    if (band === 3 || band === 4 || band === 5) counts[band] += 1;
  }
  return counts;
}

function previousTeamIndex(previous: PreviousDraw | null | undefined): Map<string, number> {
  const map = new Map<string, number>();
  if (!previous) return map;
  previous.teams.forEach((team, index) => {
    for (const playerId of team) map.set(playerId, index);
  });
  return map;
}

function overlapWithPrevious(team: Player[], previousTeam: string[]): number {
  const previous = new Set(previousTeam);
  return team.reduce((count, player) => count + (previous.has(player.id) ? 1 : 0), 0);
}

export function validateDrawnTeams(input: {
  teams: Player[][];
  perTeam: number;
  previous?: PreviousDraw | null;
}): string[] {
  const reasons: string[] = [];
  const { teams, perTeam, previous } = input;

  if (teams.length < 2) {
    reasons.push("O sorteio precisa formar pelo menos 2 times.");
    return reasons;
  }

  teams.forEach((team, index) => {
    if (team.length !== perTeam) {
      reasons.push(`O Time ${index + 1} ficou com ${team.length} jogadores; o formato pede ${perTeam}.`);
    }
    const bands = new Set(team.map(playerRatingBand));
    for (const band of REQUIRED_RATING_BANDS) {
      if (!bands.has(band)) {
        reasons.push(`O Time ${index + 1} ficou sem jogador com ${ratingBandLabel(band)}.`);
      }
    }
  });

  if (!previous?.teams.length) return reasons;

  const previousOf = previousTeamIndex(previous);
  teams.forEach((team, teamIndex) => {
    previous.teams.forEach((previousTeam, previousIndex) => {
      const overlap = overlapWithPrevious(team, previousTeam);
      if (overlap > MAX_PLAYERS_FROM_PREVIOUS_TEAM) {
        reasons.push(
          `O Time ${teamIndex + 1} repetiu ${overlap} jogadores do Time ${previousIndex + 1} anterior. O máximo é ${MAX_PLAYERS_FROM_PREVIOUS_TEAM}.`,
        );
      }
    });

    for (const player of team) {
      const lastTeam = previousOf.get(player.id);
      if (lastTeam !== undefined && lastTeam === teamIndex) {
        reasons.push(`${player.name} caiu de novo no Time ${teamIndex + 1}. No próximo sorteio o número do time precisa mudar.`);
      }
    }
  });

  return reasons;
}

export function assessDrawFeasibility(
  list: Player[],
  perTeam: number,
  previous?: PreviousDraw | null,
): string[] {
  const reasons: string[] = [];
  const need = minFieldPlayers(perTeam);
  if (list.length < need) {
    reasons.push(`São necessários ${need} jogadores de linha e há ${list.length}.`);
    return reasons;
  }

  const teamCount = Math.max(2, Math.floor(list.length / perTeam));
  const counts = countBands(list);
  for (const band of REQUIRED_RATING_BANDS) {
    if (counts[band] < teamCount) {
      reasons.push(
        `Cada um dos ${teamCount} times precisa de pelo menos um jogador com ${ratingBandLabel(band)}. Há ${counts[band]} no elenco de linha.`,
      );
    }
  }

  if (!previous?.teams.length) return reasons;

  const byId = new Map(list.map((player) => [player.id, player]));
  previous.teams.forEach((team, index) => {
    const returning = team.filter((id) => byId.has(id));
    const maxPlaceable = MAX_PLAYERS_FROM_PREVIOUS_TEAM * Math.max(0, teamCount - 1);
    if (returning.length > maxPlaceable + Math.max(0, list.length - teamCount * perTeam)) {
      reasons.push(
        `O Time ${index + 1} anterior ainda tem ${returning.length} jogadores no sorteio. Com ${teamCount} times, no máximo ${MAX_PLAYERS_FROM_PREVIOUS_TEAM} deles podem cair juntos e cada um precisa mudar de número de time.`,
      );
    }
    if (returning.length > MAX_PLAYERS_FROM_PREVIOUS_TEAM * teamCount) {
      reasons.push(
        `Não dá para separar os ${returning.length} jogadores do Time ${index + 1} anterior: cada time novo aceita no máximo ${MAX_PLAYERS_FROM_PREVIOUS_TEAM} deles.`,
      );
    }
  });

  if (teamCount < 3) {
    reasons.push(
      "Com apenas 2 times, não é possível mudar o número do time de todos os jogadores e, ao mesmo tempo, impedir que 3 colegas do time anterior fiquem juntos. Inclua mais jogadores de linha para formar pelo menos 3 times, ou o sorteio não pode cumprir as regras.",
    );
  } else if (teamCount === 3) {
    const benchSlots = list.length - teamCount * perTeam;
    const previousPlaying = previous.teams.reduce((total, team) => total + team.filter((id) => byId.has(id)).length, 0);
    const minBenchNeeded = previous.teams.filter((team) => team.filter((id) => byId.has(id)).length > 4).length;
    if (benchSlots < minBenchNeeded && previousPlaying > 0) {
      reasons.push(
        "Com 3 times, cada grupo anterior precisa deixar pelo menos um jogador de fora ou o elenco precisa mudar, senão alguém repetiria o número do time ou 3 colegas cairiam juntos.",
      );
    }
  }

  return [...new Set(reasons)];
}

function canPlace(
  team: Player[],
  teamIndex: number,
  player: Player,
  perTeam: number,
  previous: PreviousDraw | null | undefined,
  previousOf: Map<string, number>,
): boolean {
  if (team.length >= perTeam) return false;
  const lastTeam = previousOf.get(player.id);
  if (lastTeam !== undefined && lastTeam === teamIndex) return false;
  if (!previous?.teams.length) return true;
  return previous.teams.every((previousTeam) => {
    const already = overlapWithPrevious(team, previousTeam);
    return already + (previousTeam.includes(player.id) ? 1 : 0) <= MAX_PLAYERS_FROM_PREVIOUS_TEAM;
  });
}

function teamHasBands(team: Player[], extra?: Player): boolean {
  const bands = new Set(team.map(playerRatingBand));
  if (extra) bands.add(playerRatingBand(extra));
  return REQUIRED_RATING_BANDS.every((band) => bands.has(band));
}

function assignPlayers(
  playing: Player[],
  perTeam: number,
  teamCount: number,
  previous: PreviousDraw | null | undefined,
  random: () => number,
): Player[][] | null {
  const previousOf = previousTeamIndex(previous);
  const teams: Player[][] = Array.from({ length: teamCount }, () => []);
  const ordered = [...playing].sort((left, right) => {
    const leftPrev = previousOf.has(left.id) ? 0 : 1;
    const rightPrev = previousOf.has(right.id) ? 0 : 1;
    if (leftPrev !== rightPrev) return leftPrev - rightPrev;
    const leftBand = REQUIRED_RATING_BANDS.includes(playerRatingBand(left) as 3 | 4 | 5) ? 0 : 1;
    const rightBand = REQUIRED_RATING_BANDS.includes(playerRatingBand(right) as 3 | 4 | 5) ? 0 : 1;
    return leftBand - rightBand;
  });

  let nodes = 0;
  const NODE_LIMIT = 40_000;

  function search(index: number): boolean {
    if (index >= ordered.length) {
      return teams.every((team) => team.length === perTeam && teamHasBands(team));
    }
    if (nodes > NODE_LIMIT) return false;
    nodes += 1;

    const player = ordered[index];
    const open = shuffle(
      teams.map((_, teamIndex) => teamIndex).filter((teamIndex) => canPlace(teams[teamIndex], teamIndex, player, perTeam, previous, previousOf)),
      random,
    );

    open.sort((left, right) => teams[left].length - teams[right].length || teamSum(teams[left]) - teamSum(teams[right]));

    for (const teamIndex of open) {
      teams[teamIndex].push(player);
      const remainingSlots = perTeam - teams[teamIndex].length;
      const missingBands = REQUIRED_RATING_BANDS.filter((band) => !teams[teamIndex].some((item) => playerRatingBand(item) === band)).length;
      if (missingBands <= remainingSlots && search(index + 1)) return true;
      teams[teamIndex].pop();
    }
    return false;
  }

  return search(0) ? teams.map((team) => [...team]) : null;
}

function choosePlayingSet(list: Player[], perTeam: number, teamCount: number, random: () => number): Player[] | null {
  const slots = teamCount * perTeam;
  const shuffled = shuffle(list, random);
  const picked: Player[] = [];
  const used = new Set<string>();

  for (const band of REQUIRED_RATING_BANDS) {
    const pool = shuffled.filter((player) => playerRatingBand(player) === band && !used.has(player.id));
    if (pool.length < teamCount) return null;
    for (const player of pool.slice(0, teamCount)) {
      picked.push(player);
      used.add(player.id);
    }
  }

  for (const player of shuffled) {
    if (picked.length >= slots) break;
    if (used.has(player.id)) continue;
    picked.push(player);
    used.add(player.id);
  }

  return picked.length === slots ? shuffle(picked, random) : null;
}

function improveBalance(
  teams: Player[][],
  previous: PreviousDraw | null | undefined,
): void {
  const previousOf = previousTeamIndex(previous);

  for (let step = 0; step < 60; step += 1) {
    const sums = teams.map(teamSum);
    const hi = sums.indexOf(Math.max(...sums));
    const lo = sums.indexOf(Math.min(...sums));
    let best: [number, number] | null = null;
    let gap = sums[hi] - sums[lo];

    teams[hi].forEach((left, i) => {
      teams[lo].forEach((right, j) => {
        const delta = playerCardOverall(left) - playerCardOverall(right);
        const nextGap = Math.abs(gap - 2 * delta);
        if (!(delta > 0 && nextGap < gap - 1e-9)) return;

        const nextHi = teams[hi].map((player, index) => (index === i ? right : player));
        const nextLo = teams[lo].map((player, index) => (index === j ? left : player));
        if (!teamHasBands(nextHi) || !teamHasBands(nextLo)) return;
        if (validateDrawnTeams({ teams: teams.map((team, index) => (index === hi ? nextHi : index === lo ? nextLo : team)), perTeam: teams[0].length, previous }).length) {
          return;
        }
        if (previousOf.get(left.id) === lo || previousOf.get(right.id) === hi) return;

        gap = nextGap;
        best = [i, j];
      });
    });

    if (best === null) break;
    const swap: [number, number] = best;
    [teams[hi][swap[0]], teams[lo][swap[1]]] = [teams[lo][swap[1]], teams[hi][swap[0]]];
  }
}

function drawSignature(teams: Player[][]): string {
  return teams
    .map((team) =>
      team
        .map((player) => player.id)
        .sort()
        .join(","),
    )
    .join("|");
}

function previousSignature(previous: PreviousDraw | null | undefined): string {
  if (!previous) return "";
  return previous.teams.map((team) => [...team].sort().join(",")).join("|");
}

export function drawTeams(list: Player[], perTeam: number, seed: number, previous?: PreviousDraw | null): DrawOutcome {
  const feasibility = assessDrawFeasibility(list, perTeam, previous);
  if (feasibility.length) {
    return { ok: false, reasons: feasibility };
  }

  const teamCount = Math.max(2, Math.floor(list.length / perTeam));
  const previousKey = previousSignature(previous);

  for (let attempt = 0; attempt < DRAW_ATTEMPTS; attempt += 1) {
    const attemptSeed = seed + attempt * 97;
    const random = rng(attemptSeed);
    const playing = choosePlayingSet(list, perTeam, teamCount, random);
    if (!playing) {
      return {
        ok: false,
        reasons: ["Não há jogadores suficientes com média 5, 4 e 3 para montar todos os times."],
      };
    }

    const assigned = assignPlayers(playing, perTeam, teamCount, previous, random);
    if (!assigned) continue;

    improveBalance(assigned, previous);
    const reasons = validateDrawnTeams({ teams: assigned, perTeam, previous });
    if (reasons.length) continue;
    if (previousKey && drawSignature(assigned) === previousKey) continue;

    const playingIds = new Set(playing.map((player) => player.id));
    const bench = list.filter((player) => !playingIds.has(player.id));
    const sums = assigned.map(teamSum);
    return {
      ok: true,
      teams: assigned,
      bench,
      diff: Math.max(...sums) - Math.min(...sums),
      seed: attemptSeed,
    };
  }

  return {
    ok: false,
    reasons: [
      "Não foi possível gerar times que cumpram todas as regras com o elenco atual. O sorteio não foi confirmado.",
      ...assessDrawFeasibility(list, perTeam, previous),
    ],
  };
}

export function formatTeamsSummary(input: {
  rachaName: string;
  teams: Player[][];
  goalkeepers: Player[];
  bench: Player[];
  diff: number;
}): string {
  const blocks = input.teams.map((team, index) => {
    const average = (teamSum(team) / team.length).toFixed(2);
    const lines = team.map((player) => `• ${player.name} (${player.position})`).join("\n");
    return `*Time ${index + 1}* (${team.length} na linha | Média ${average})\n${lines}`;
  });

  let text = `*${input.rachaName.toUpperCase()} - TIMES SORTEADOS*\n\n${blocks.join("\n\n")}`;
  if (input.goalkeepers.length) {
    text += `\n\n*Goleiros (fora da linha):* ${input.goalkeepers.map((player) => player.name).join(", ")}`;
  }
  if (input.bench.length) {
    text += `\n\n*Aguardando:* ${input.bench.map((player) => player.name).join(", ")}`;
  }
  text += `\n\nEquilíbrio (diferença entre somas): ${input.diff.toFixed(2)}`;
  return text;
}
