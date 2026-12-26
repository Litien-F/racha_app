import { playerOverall, type Player } from "@/domain/player";

export type DrawResult = {
  teams: Player[][];
  bench: Player[];
  diff: number;
};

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
  return team.reduce((total, player) => total + playerOverall(player.attributes), 0);
}

export function minFieldPlayers(format: number): number {
  return format * 2;
}

export function drawTeams(list: Player[], perTeam: number, seed: number): DrawResult {
  const random = rng(seed);
  const teamCount = Math.max(2, Math.floor(list.length / perTeam));
  const teams: Player[][] = Array.from({ length: teamCount }, () => []);
  const pool = shuffle(list, random);
  const playing = pool.slice(0, teamCount * perTeam).sort((a, b) => playerOverall(b.attributes) - playerOverall(a.attributes));
  const bench = pool.slice(teamCount * perTeam);

  for (const player of playing) {
    const open = teams
      .filter((team) => team.length < perTeam)
      .sort((a, b) => teamSum(a) - teamSum(b) || a.length - b.length);
    open[0].push(player);
  }

  for (let step = 0; step < 60; step += 1) {
    const sums = teams.map(teamSum);
    const hi = sums.indexOf(Math.max(...sums));
    const lo = sums.indexOf(Math.min(...sums));
    let best: [number, number] | null = null;
    let gap = sums[hi] - sums[lo];

    teams[hi].forEach((left, i) => {
      teams[lo].forEach((right, j) => {
        const delta = playerOverall(left.attributes) - playerOverall(right.attributes);
        const nextGap = Math.abs(gap - 2 * delta);
        if (delta > 0 && nextGap < gap - 1e-9) {
          gap = nextGap;
          best = [i, j];
        }
      });
    });

    if (best === null) break;
    const swap: [number, number] = best;
    [teams[hi][swap[0]], teams[lo][swap[1]]] = [teams[lo][swap[1]], teams[hi][swap[0]]];
  }

  const sums = teams.map(teamSum);
  return { teams, bench, diff: Math.max(...sums) - Math.min(...sums) };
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
