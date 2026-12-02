import { useCallback, useEffect, useState } from "react";
import { createPreference } from "../../shared/storage";
import {
  DEFAULT_THEME_ID,
  findTheme,
  infoInk,
  xpInk,
  type Theme,
} from "./themes";

/** Thème choisi par l'utilisateur (enregistré seulement à son choix). */
const themePreference = createPreference(
  "theme-choice",
  "",
  (value): value is string => value !== "",
);

/**
 * Ancienne préférence, enregistrée à chaque ouverture : « frappe » (l'ancien
 * thème sombre par défaut) n'était donc pas forcément un choix, et laisse
 * place au nouveau défaut clair. Les autres thèmes sont repris.
 */
const legacyPreference = createPreference(
  "theme",
  "",
  (value): value is string => value !== "",
);

export function storedThemeId(): string {
  const chosen = themePreference.load();
  if (chosen !== "") return chosen;
  const legacy = legacyPreference.load();
  return legacy !== "" && legacy !== "frappe" ? legacy : DEFAULT_THEME_ID;
}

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
  s.setProperty("--color-info-ink", infoInk(theme.scheme));
  document.documentElement.style.colorScheme = theme.scheme;
  // Barre d'état du navigateur et de l'app installée.
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", c.bg);
}

/** Applique le thème enregistré avant le premier affichage (pas de flash). */
export function applyStoredTheme(): void {
  applyTheme(findTheme(storedThemeId()));
}

export function useTheme() {
  const [themeId, setThemeId] = useState<string>(storedThemeId);

  const theme = findTheme(themeId);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const selectTheme = useCallback((id: string) => {
    themePreference.save(id);
    setThemeId(id);
  }, []);

  return { theme, selectTheme };
}
