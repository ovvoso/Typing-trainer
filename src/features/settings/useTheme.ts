import { useCallback, useEffect, useState } from "react";
import { createPreference } from "../../shared/storage";
import { DEFAULT_THEME_ID, findTheme, xpInk, type Theme } from "./themes";

const themePreference = createPreference(
  "theme",
  DEFAULT_THEME_ID,
  (value): value is string => value !== "",
);

function applyTheme(theme: Theme) {
  const s = document.documentElement.style;
  const c = theme.colors;
  s.setProperty("--color-bg", c.bg);
  s.setProperty("--color-surface", c.surface);
  s.setProperty("--color-border", c.border);
  s.setProperty("--color-text", c.text);
  s.setProperty("--color-muted", c.muted);
  s.setProperty("--color-subtle", c.subtle);
  s.setProperty("--color-accent", c.accent);
  s.setProperty("--color-accent-ink", c.accentInk);
  s.setProperty("--color-on-accent", c.onAccent);
  s.setProperty("--color-error", c.error);
  s.setProperty("--color-error-extra", c.errorExtra);
  s.setProperty("--color-xp-ink", xpInk(theme.scheme));
  document.documentElement.style.colorScheme = theme.scheme;
  // Barre d'état du navigateur et de l'app installée.
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", c.bg);
}

/** Applique le thème enregistré avant le premier affichage (pas de flash). */
export function applyStoredTheme(): void {
  applyTheme(findTheme(themePreference.load()));
}

export function useTheme() {
  const [themeId, setThemeId] = useState<string>(() => themePreference.load());

  const theme = findTheme(themeId);

  useEffect(() => {
    applyTheme(theme);
    themePreference.save(theme.id);
  }, [theme]);

  const selectTheme = useCallback((id: string) => {
    setThemeId(id);
  }, []);

  return { theme, selectTheme };
}
