import type { ReactNode } from "react";
import type { Heatmap } from "../keyboard/heatmap";
import { VirtualKeyboard } from "../keyboard/VirtualKeyboard";
import { useT } from "../../shared/i18n";

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-lg border-2 border-b-4 border-border px-1.5 py-0.5 font-mono text-xs font-bold text-text">
      {children}
    </kbd>
  );
}

/**
 * Sous la zone de frappe : clavier virtuel (prochaine touche, doigt et carte
 * des erreurs ; masqué sur petit écran, où il ne tient pas) et raccourcis.
 */
export function TypingFooter({
  nextChar,
  heatmap,
}: {
  nextChar: string | null;
  heatmap: Heatmap;
}) {
  const t = useT();
  return (
    <>
      <div className="hidden sm:block">
        <VirtualKeyboard nextChar={nextChar} heatmap={heatmap} />
      </div>
      <p className="hidden justify-center gap-6 text-sm text-subtle sm:flex">
        <span>
          <Kbd>Tab</Kbd> {t({ fr: "recommencer", en: "restart" })}
        </span>
        <span>
          <Kbd>{t({ fr: "Retour", en: "Backspace" })}</Kbd>{" "}
          {t({ fr: "corriger", en: "correct" })}
        </span>
      </p>
    </>
  );
}
