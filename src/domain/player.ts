export const PLAYER_POSITIONS = ["Goleiro", "Defensor", "Meia", "Atacante"] as const;

export type PlayerPosition = (typeof PLAYER_POSITIONS)[number];

export const PLAYER_ATTRS = [
  { key: "attack", short: "ATA", label: "Ataque" },
  { key: "speed", short: "VEL", label: "Velocidade" },
  { key: "defense", short: "DEF", label: "Defesa" },
  { key: "technique", short: "TEC", label: "Técnica" },
  { key: "strength", short: "FOR", label: "Força" },
] as const;

export type PlayerAttrKey = (typeof PLAYER_ATTRS)[number]["key"];

export const POSITION_SHORT: Record<PlayerPosition, string> = {
  Goleiro: "GOL",
  Defensor: "DEF",
  Meia: "MEI",
  Atacante: "ATA",
};

export type PlayerAttributes = Record<PlayerAttrKey, number>;

export const DEFAULT_PHOTO_X = 50;
export const DEFAULT_PHOTO_Y = 50;

export type PlayerVoteAverage = {
  voteCount: number;
  overall: number;
  attributes: PlayerAttributes;
};

export type Player = {
  id: string;
  rachaId: string;
  name: string;
  position: PlayerPosition;
  attributes: PlayerAttributes;
  confirmed: boolean;
  photoUrl: string | null;
  photoX: number;
  photoY: number;
  voteAverage: PlayerVoteAverage | null;
};

export function clampPhotoFocus(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_PHOTO_X;
  return Math.min(100, Math.max(0, Math.round(value * 10) / 10));
}

export function playerOverall(attributes: PlayerAttributes): number {
  const total =
    attributes.attack + attributes.speed + attributes.defense + attributes.technique + attributes.strength;
  return total / 5;
}

export function playerCardAttributes(
  player: Pick<Player, "attributes"> & { voteAverage?: PlayerVoteAverage | null },
): PlayerAttributes {
  return player.voteAverage?.attributes ?? player.attributes;
}

export function playerCardOverall(
  player: Pick<Player, "attributes"> & { voteAverage?: PlayerVoteAverage | null },
): number {
  return player.voteAverage?.overall ?? playerOverall(player.attributes);
}

export function formatCardStat(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function playerNameTaken(players: Array<Pick<Player, "name">>, name: string): boolean {
  const needle = name.trim().toLowerCase();
  if (!needle) return false;
  return players.some((player) => player.name.trim().toLowerCase() === needle);
}

export function cardTier(overall: number): "special" | "gold" {
  return overall >= 3.4 ? "special" : "gold";
}

export function playerPhotoUrl(rachaId: string, playerId: string): string {
  return `/api/rachas/${rachaId}/players/${playerId}/photo`;
}

export function playerMatchesQuery(player: Pick<Player, "name" | "position">, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return player.name.toLowerCase().includes(needle) || player.position.toLowerCase().includes(needle);
}
