import { useCallback, useEffect, useState } from "react";
import { createPreference } from "../shared/storage";
import { DEFAULT_THEME_ID, findTheme, type Theme } from "../data/themes";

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
  s.setProperty("--color-text", c.text);
  s.setProperty("--color-muted", c.muted);
  s.setProperty("--color-subtle", c.subtle);
  s.setProperty("--color-accent", c.accent);
  s.setProperty("--color-error", c.error);
  s.setProperty("--color-error-extra", c.errorExtra);
  document.documentElement.style.colorScheme =
    theme.id === "solarized-light" ? "light" : "dark";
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
