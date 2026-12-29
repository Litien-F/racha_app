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

export const INITIAL_ATTR_MIN = 1;
export const INITIAL_ATTR_MAX = 3;
export const INITIAL_ATTR_STEP = 1;
export const DEFAULT_INITIAL_ATTR = 3;

export function isInitialPlayerAttr(value: number): boolean {
  return Number.isInteger(value) && value >= INITIAL_ATTR_MIN && value <= INITIAL_ATTR_MAX;
}

export function parseInitialPlayerAttr(raw: unknown): number | null {
  if (typeof raw === "number") {
    return isInitialPlayerAttr(raw) ? raw : null;
  }
  if (typeof raw !== "string") return null;
  const normalized = raw.trim();
  if (!/^[1-3]$/.test(normalized)) return null;
  return Number(normalized);
}

export function clampInitialPlayerAttr(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_INITIAL_ATTR;
  return Math.min(INITIAL_ATTR_MAX, Math.max(INITIAL_ATTR_MIN, Math.round(value)));
}

export function stepInitialPlayerAttr(value: number, direction: -1 | 1): number {
  return clampInitialPlayerAttr(value + direction * INITIAL_ATTR_STEP);
}

export function parseInitialAttrInputs(attributes: PlayerAttributes): PlayerAttributes | null {
  const parsed = {} as PlayerAttributes;
  for (const item of PLAYER_ATTRS) {
    const value = parseInitialPlayerAttr(attributes[item.key]);
    if (value === null) return null;
    parsed[item.key] = value;
  }
  return parsed;
}

export function playerNameTaken(
  players: Array<Pick<Player, "name"> & { id?: string }>,
  name: string,
  exceptId?: string,
): boolean {
  const needle = name.trim().toLowerCase();
  if (!needle) return false;
  return players.some(
    (player) => (!exceptId || player.id !== exceptId) && player.name.trim().toLowerCase() === needle,
  );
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
