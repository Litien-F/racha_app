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

export const PLAYER_ATTR_MIN = 1;
export const PLAYER_ATTR_MAX = 5;
export const PLAYER_ATTR_STEP = 0.5;

export function formatAttrInput(value: number): string {
  return Number.isInteger(value) ? String(value) : String(value).replace(".", ",");
}

export function snapPlayerAttr(value: number): number {
  if (!Number.isFinite(value)) return 3;
  const snapped = Math.round(value / PLAYER_ATTR_STEP) * PLAYER_ATTR_STEP;
  return Math.min(PLAYER_ATTR_MAX, Math.max(PLAYER_ATTR_MIN, snapped));
}

export function stepPlayerAttr(raw: string, direction: -1 | 1): string {
  const parsed = parsePlayerAttr(raw);
  const base = parsed ?? 3;
  return formatAttrInput(snapPlayerAttr(base + direction * PLAYER_ATTR_STEP));
}

export function isAllowedAttrDraft(raw: string): boolean {
  const value = raw.trim();
  if (value === "") return true;
  if (/^[1-5]$/.test(value)) return true;
  if (/^[1-4][.,]$/.test(value)) return true;
  if (/^[1-4][.,]5$/.test(value)) return true;
  return false;
}

export function attrInputDefaults(attributes: PlayerAttributes): Record<PlayerAttrKey, string> {
  return {
    attack: formatAttrInput(attributes.attack),
    speed: formatAttrInput(attributes.speed),
    defense: formatAttrInput(attributes.defense),
    technique: formatAttrInput(attributes.technique),
    strength: formatAttrInput(attributes.strength),
  };
}

export function parseAttrInputs(inputs: Record<PlayerAttrKey, string>): PlayerAttributes | null {
  const parsed = {} as PlayerAttributes;
  for (const item of PLAYER_ATTRS) {
    const value = parsePlayerAttr(inputs[item.key]);
    if (value === null) return null;
    parsed[item.key] = value;
  }
  return parsed;
}

export function previewAttrInputs(
  inputs: Record<PlayerAttrKey, string>,
  fallback: PlayerAttributes,
): PlayerAttributes {
  const next = { ...fallback };
  for (const item of PLAYER_ATTRS) {
    const value = parsePlayerAttr(inputs[item.key]);
    if (value !== null) next[item.key] = value;
  }
  return next;
}

export function parsePlayerAttr(raw: unknown): number | null {
  if (typeof raw === "number") {
    return isPlayerAttr(raw) ? raw : null;
  }
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().replace(",", ".");
  if (!/^\d+(?:\.\d+)?$/.test(normalized)) return null;
  const value = Number(normalized);
  return isPlayerAttr(value) ? value : null;
}

export function isPlayerAttr(value: number): boolean {
  return (
    Number.isFinite(value) &&
    value >= PLAYER_ATTR_MIN &&
    value <= PLAYER_ATTR_MAX &&
    Number.isInteger(value * 2)
  );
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
