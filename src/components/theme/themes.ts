export const THEMES = [
  { id: "stadium", label: "Stadium" },
  { id: "ceara", label: "Ceará" },
  { id: "fortaleza", label: "Fortaleza" },
  { id: "jesus", label: "JESUS" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

export function isTheme(value: string): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}

export function normalizeTheme(stored: string | null): ThemeId {
  if (stored === "aura") return "jesus";
  return stored && isTheme(stored) ? stored : "stadium";
}
