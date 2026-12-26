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

export type Player = {
  id: string;
  rachaId: string;
  name: string;
  position: PlayerPosition;
  attributes: PlayerAttributes;
  confirmed: boolean;
  photoUrl: string;
};

export function playerOverall(attributes: PlayerAttributes): number {
  const total =
    attributes.attack + attributes.speed + attributes.defense + attributes.technique + attributes.strength;
  return total / 5;
}

export function cardTier(overall: number): "special" | "gold" {
  return overall >= 3.4 ? "special" : "gold";
}

export function playerPhotoUrl(rachaId: string, playerId: string): string {
  return `/api/rachas/${rachaId}/players/${playerId}/photo`;
}
