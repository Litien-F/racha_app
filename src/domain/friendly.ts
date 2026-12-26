import { playerOverall, type Player } from "@/domain/player";

export type FriendlyStep = "kind" | "setup" | "line" | "apt1" | "apt2" | "manual" | "result";

export type FriendlyState = {
  step: FriendlyStep;
  internal: boolean | null;
  name1: string;
  name2: string;
  mode: "auto" | "manual" | null;
  line: number;
  apt1: string[];
  apt2: string[];
  team1: string[];
  team2: string[];
  bench1: string[];
  bench2: string[];
  error: string;
};

export function emptyFriendly(format: number): FriendlyState {
  return {
    step: "kind",
    internal: null,
    name1: "",
    name2: "",
    mode: null,
    line: format,
    apt1: [],
    apt2: [],
    team1: [],
    team2: [],
    bench1: [],
    bench2: [],
    error: "",
  };
}

export function friendlyNamesError(name1: string, name2: string): string {
  const a = name1.trim();
  const b = name2.trim();
  if (a.length < 2 || b.length < 2) {
    return "Informe o nome dos dois times, com ao menos 2 caracteres.";
  }
  if (a.toLowerCase() === b.toLowerCase()) {
    return "Os times precisam de nomes diferentes.";
  }
  return "";
}

function byOverall(a: Player, b: Player): number {
  return playerOverall(b.attributes) - playerOverall(a.attributes) || a.name.localeCompare(b.name);
}

export function pickTeamFromPool(
  pool: Player[],
  line: number,
  teamName: string,
): { team: Player[]; bench: Player[] } | { error: string } {
  if (line < 3) {
    return { error: "A linha precisa de pelo menos 3 jogadores, para ter defensor, meia e atacante." };
  }

  const goalkeepers = pool.filter((player) => player.position === "Goleiro").sort(byOverall);
  const defenders = pool.filter((player) => player.position === "Defensor").sort(byOverall);
  const midfielders = pool.filter((player) => player.position === "Meia").sort(byOverall);
  const forwards = pool.filter((player) => player.position === "Atacante").sort(byOverall);

  if (!goalkeepers.length) {
    return { error: `${teamName} precisa de 1 goleiro apto. O goleiro entra à parte da linha.` };
  }
  if (!defenders.length || !midfielders.length || !forwards.length) {
    return { error: `${teamName} precisa de ao menos 1 defensor, 1 meia e 1 atacante aptos.` };
  }

  const field = [...defenders, ...midfielders, ...forwards];
  if (field.length < line) {
    return { error: `${teamName} precisa de ${line} jogadores de linha aptos e há ${field.length}.` };
  }

  const picked = [defenders[0], midfielders[0], forwards[0]];
  const used = new Set(picked.map((player) => player.id));
  field
    .filter((player) => !used.has(player.id))
    .sort(byOverall)
    .slice(0, line - 3)
    .forEach((player) => picked.push(player));

  const team = [goalkeepers[0], ...picked];
  const taken = new Set(team.map((player) => player.id));
  return { team, bench: pool.filter((player) => !taken.has(player.id)).sort(byOverall) };
}

export function splitManualRoster(players: Player[], line: number): { gk: Player | null; line: Player[]; bench: Player[] } {
  const goalkeepers = players.filter((player) => player.position === "Goleiro");
  const field = players.filter((player) => player.position !== "Goleiro");
  return {
    gk: goalkeepers[0] || null,
    line: field.slice(0, line),
    bench: [...goalkeepers.slice(1), ...field.slice(line)],
  };
}

export function playersByIds(players: Player[], ids: string[]): Player[] {
  return ids.map((id) => players.find((player) => player.id === id)).filter((player): player is Player => Boolean(player));
}

export function friendlyRoster(
  players: Player[],
  ids: string[],
  benchIds: string[],
  mode: FriendlyState["mode"],
  line: number,
): { gk: Player | null; line: Player[]; bench: Player[] } {
  if (mode === "auto") {
    const team = playersByIds(players, ids);
    return {
      gk: team.find((player) => player.position === "Goleiro") || null,
      line: team.filter((player) => player.position !== "Goleiro"),
      bench: playersByIds(players, benchIds),
    };
  }
  return splitManualRoster(playersByIds(players, ids), line);
}

function teamSum(players: Player[]): number {
  return players.reduce((total, player) => total + playerOverall(player.attributes), 0);
}

export function friendlySummary(input: {
  name1: string;
  name2: string;
  internal: boolean;
  roster1: { gk: Player | null; line: Player[]; bench: Player[] };
  roster2: { gk: Player | null; line: Player[]; bench: Player[] };
}): string {
  const block = (name: string, roster: { gk: Player | null; line: Player[]; bench: Player[] }) => {
    const linePlayers = [roster.gk, ...roster.line].filter((player): player is Player => Boolean(player));
    const average = roster.line.length ? (teamSum(roster.line) / roster.line.length).toFixed(2) : "—";
    const lines = linePlayers.map((player) => `• ${player.name} (${player.position})`).join("\n");
    const bench = roster.bench.length ? `\nReservas: ${roster.bench.map((player) => player.name).join(", ")}` : "";
    return `*${name}* (${roster.line.length} na linha | Média ${average})\n${lines}${bench}`;
  };

  const second = input.internal ? block(input.name2, input.roster2) : `*${input.name2}* (adversário)`;
  return `*AMISTOSO*\n\n${block(input.name1, input.roster1)}\n\n${second}`;
}
