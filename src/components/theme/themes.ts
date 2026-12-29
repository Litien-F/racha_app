export const THEMES = [
  { id: "stadium", label: "Stadium" },
  { id: "ceara", label: "Ceará" },
  { id: "fortaleza", label: "Fortaleza" },
  { id: "jesus", label: "JESUS" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

export const THEME_SRC: Record<ThemeId, string> = {
  stadium: "/themes/stadium.jpg",
  ceara: "/themes/ceara.jpg",
  fortaleza: "/themes/fortaleza.jpg",
  jesus: "/themes/jesus.jpg",
};

const listeners = new Set<() => void>();

export function isTheme(value: string): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}

export function normalizeTheme(stored: string | null): ThemeId {
  if (stored === "aura") return "jesus";
  return stored && isTheme(stored) ? stored : "stadium";
}

export function subscribeTheme(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function readTheme(): ThemeId {
  const stored = window.localStorage.getItem("racha-theme");
  const theme = normalizeTheme(stored);
  if (stored !== theme) {
    window.localStorage.setItem("racha-theme", theme);
  }
  return theme;
}

export function writeTheme(theme: ThemeId) {
  window.localStorage.setItem("racha-theme", theme);
  document.documentElement.dataset.theme = theme;
  for (const listener of listeners) listener();
}
