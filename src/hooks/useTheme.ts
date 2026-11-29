import { useCallback, useEffect, useState } from "react";
import { DEFAULT_THEME_ID, themes, type Theme } from "../data/themes";

const KEY = "frappe.theme";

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
  const [themeId, setThemeId] = useState<string>(
    () => localStorage.getItem(KEY) ?? DEFAULT_THEME_ID,
  );

  const theme = themes.find((t) => t.id === themeId) ?? themes[0];

  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem(KEY, theme.id);
  }, [theme]);

  const selectTheme = useCallback((id: string) => setThemeId(id), []);

  return { theme, selectTheme };
}
