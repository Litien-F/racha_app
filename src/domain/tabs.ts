export const RACHA_TABS = [
  { id: "ranking", label: "Ranking" },
  { id: "jogadores", label: "Jogadores" },
  { id: "times", label: "Times" },
  { id: "amistosos", label: "Amistosos" },
  { id: "videos", label: "Vídeos" },
] as const;

export type RachaTabId = (typeof RACHA_TABS)[number]["id"];

export function parseRachaTab(value: string | string[] | undefined): RachaTabId {
  const tab = Array.isArray(value) ? value[0] : value;
  return RACHA_TABS.some((item) => item.id === tab) ? (tab as RachaTabId) : "ranking";
}
