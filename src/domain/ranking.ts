export const RANKING_PERIODS = [
  { id: "w", label: "Semanal" },
  { id: "m", label: "Mensal" },
  { id: "y", label: "Anual" },
] as const;

export type RankingPeriod = (typeof RANKING_PERIODS)[number]["id"];

export type RankingRow = {
  playerId: string;
  name: string;
  position: string;
  goals: number;
};

export function parseRankingPeriod(value: string | string[] | undefined): RankingPeriod {
  const period = Array.isArray(value) ? value[0] : value;
  return RANKING_PERIODS.some((item) => item.id === period) ? (period as RankingPeriod) : "w";
}

export function periodStart(period: RankingPeriod, now = new Date()): Date {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  if (period === "y") {
    start.setMonth(0, 1);
    return start;
  }

  if (period === "m") {
    start.setDate(1);
    return start;
  }

  const weekday = start.getDay();
  const mondayOffset = weekday === 0 ? 6 : weekday - 1;
  start.setDate(start.getDate() - mondayOffset);
  return start;
}

export function sortRanking(rows: RankingRow[]): RankingRow[] {
  return [...rows]
    .filter((row) => row.goals > 0)
    .sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name, "pt-BR"));
}
