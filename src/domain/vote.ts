import { PLAYER_ATTRS, playerOverall, type PlayerAttributes, type PlayerVoteAverage } from "@/domain/player";

export const VOTE_ATTR_MIN = 1;
export const VOTE_ATTR_MAX = 5;
export const VOTE_ATTR_STEP = 1;
export const DEFAULT_VOTE_ATTR = 3;

export function averagePlayerVotes(votes: PlayerAttributes[]): PlayerVoteAverage | null {
  if (votes.length === 0) return null;

  const totals: PlayerAttributes = { attack: 0, speed: 0, defense: 0, technique: 0, strength: 0 };
  for (const vote of votes) {
    for (const item of PLAYER_ATTRS) {
      totals[item.key] += vote[item.key];
    }
  }

  const attributes = Object.fromEntries(
    PLAYER_ATTRS.map((item) => [item.key, round2(totals[item.key] / votes.length)]),
  ) as PlayerAttributes;

  return {
    voteCount: votes.length,
    overall: round2(playerOverall(attributes)),
    attributes,
  };
}

export function isVoteAttr(value: number): boolean {
  return Number.isInteger(value) && value >= VOTE_ATTR_MIN && value <= VOTE_ATTR_MAX;
}

export function parseVoteAttr(raw: unknown): number | null {
  if (typeof raw === "number") {
    return isVoteAttr(raw) ? raw : null;
  }
  if (typeof raw !== "string") return null;
  const normalized = raw.trim();
  if (!/^[1-5]$/.test(normalized)) return null;
  return Number(normalized);
}

export function clampVoteAttr(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_VOTE_ATTR;
  return Math.min(VOTE_ATTR_MAX, Math.max(VOTE_ATTR_MIN, Math.round(value)));
}

export function stepVoteAttr(value: number, direction: -1 | 1): number {
  return clampVoteAttr(value + direction * VOTE_ATTR_STEP);
}

export function defaultVoteAttributes(): PlayerAttributes {
  return {
    attack: DEFAULT_VOTE_ATTR,
    speed: DEFAULT_VOTE_ATTR,
    defense: DEFAULT_VOTE_ATTR,
    technique: DEFAULT_VOTE_ATTR,
    strength: DEFAULT_VOTE_ATTR,
  };
}

export function voteBlockReason(voterId: string, targetId: string, alreadyVoted: boolean): string | null {
  if (!voterId) return "Selecione o seu nome na lista de jogadores.";
  if (voterId === targetId) return "Você não pode votar em si mesmo.";
  if (alreadyVoted) return "Você já votou neste jogador.";
  return null;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
