import { createContext, useCallback, useContext, useState } from "react";
import { createPreference } from "../../shared/storage";
import { AZERTY, LAYOUTS, type Layout, type LayoutId } from "./layout";

/** Disposition choisie dans les réglages (AZERTY par défaut). */
export const layoutPreference = createPreference(
  "layout",
  "azerty",
  (value): value is LayoutId => Object.keys(LAYOUTS).includes(value),
);

/** Disposition en cours, fournie par l'application. */
export const LayoutContext = createContext<Layout>(AZERTY);

/** Disposition du clavier de l'utilisateur (clavier virtuel, doigts, leçons). */
export function useLayout(): Layout {
  return useContext(LayoutContext);
}

/** Disposition choisie, mémorisée sur l'appareil. */
export function useKeyboardLayout() {
  const [layout, setLayout] = useState(() => LAYOUTS[layoutPreference.load()]);
  const selectLayout = useCallback((id: LayoutId) => {
    layoutPreference.save(id);
    setLayout(LAYOUTS[id]);
  }, []);
  return { layout, selectLayout };
}
