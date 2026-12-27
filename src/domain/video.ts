export type Video = {
  id: string;
  rachaId: string;
  title: string;
  url: string;
  recordedAt: string;
};

export const TTB_WEB = "https://prod-tothebox.softbuilder.com.br/login/";
export const TTB_ANDROID_PKG = "br.com.softbuilder.tothebox";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isVideoDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return false;
  return localDateValue(parsed) === value;
}

export function localDateValue(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function parseVideoDate(value: string | string[] | undefined, fallback = localDateValue()): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && isVideoDate(raw) ? raw : fallback;
}

export function formatVideoDate(value: string): string {
  if (!isVideoDate(value)) return value;
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

export function videoMatchesQuery(video: Pick<Video, "title">, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return video.title.toLowerCase().includes(needle);
}

export function uniqueSortedDates(dates: string[]): string[] {
  return [...new Set(dates.filter(isVideoDate))].sort((a, b) => b.localeCompare(a));
}
