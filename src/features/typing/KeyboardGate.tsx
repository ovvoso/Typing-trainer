import { useEffect, useState } from "react";
import { Keyboard } from "lucide-react";
import { createPreference } from "../../shared/storage";
import { useT } from "../../shared/i18n";
import { Button } from "../../shared/ui/Button";
import { Mascot } from "../mascot/Mascot";

/** L'appareil a déjà montré un vrai clavier (ou la personne l'a confirmé). */
const keyboardPreference = createPreference(
  "keyboard",
  "unknown",
  (value): value is "unknown" | "yes" => value === "unknown" || value === "yes",
);

/**
 * Écran tactile seul (téléphone, tablette sans souris ni pavé) : sans clavier
 * branché, on ne peut pas faire l'exercice. Un ordinateur, même tactile, a
 * aussi un pointeur précis et n'est jamais concerné.
 */
function touchOnly(): boolean {
  if (typeof window.matchMedia !== "function") return false;
  return (
    window.matchMedia("(pointer: coarse)").matches &&
    !window.matchMedia("(any-pointer: fine)").matches
  );
}

/**
 * Sur un écran tactile sans clavier, Clac explique qu'il faut un clavier.
 * L'exercice reste en place juste en dessous : la première touche tapée sur
 * un vrai clavier, ou « J'ai un clavier », fait disparaître le message, et
 * l'appareil s'en souvient.
 */
export function KeyboardGate() {
  const t = useT();
  const [show, setShow] = useState(
    () => touchOnly() && keyboardPreference.load() !== "yes",
  );

  useEffect(() => {
    if (!show) return;
    const onKey = () => {
      keyboardPreference.save("yes");
      setShow(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [show]);

  if (!show) return null;
  return (
    <section
      aria-labelledby="keyboard-gate"
      className="flex w-full flex-col items-center gap-4 rounded-3xl border-2 border-info/50 bg-info/10 p-5 text-center"
    >
      <div className="flex items-center gap-4 text-left">
        <Mascot mood="think" size={72} className="shrink-0" />
        <div className="flex flex-col gap-1">
          <h2 id="keyboard-gate" className="text-lg font-black text-text">
            {t({ fr: "Branche un clavier", en: "Plug in a keyboard" })}
          </h2>
          <p className="text-sm text-subtle">
            {t({
              fr: "Ici, on apprend à taper sur un vrai clavier. Branche-en un, ou reprends sur ton ordinateur : tes progrès t'y attendent.",
              en: "Here you learn to type on a real keyboard. Plug one in, or continue on your computer: your progress is waiting there.",
            })}
          </p>
        </div>
      </div>
      <Button
        variant="secondary"
        icon={<Keyboard size={20} aria-hidden="true" />}
        onClick={() => {
          keyboardPreference.save("yes");
          setShow(false);
        }}
      >
        {t({ fr: "J'ai un clavier", en: "I have a keyboard" })}
      </Button>
    </section>
  );
}
