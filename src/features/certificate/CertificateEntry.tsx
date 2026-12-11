import { useState } from "react";
import { Award } from "lucide-react";
import { hrefFor } from "../../app/routes";
import { certificateStore, levelOf } from "./certificate";
import { useT } from "../../shared/i18n";

/** Accès au test certifié, avec le meilleur certificat obtenu. */
export function CertificateEntry() {
  const t = useT();
  const [best] = useState(() => certificateStore.load().best);
  return (
    <section className="flex flex-col gap-4 rounded-3xl border-2 border-accent/50 bg-accent/10 p-5 sm:flex-row sm:items-center">
      <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-on-accent">
        <Award size={32} aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 className="text-lg font-black text-text">
          {t({ fr: "Test de vitesse certifié", en: "Certified speed test" })}
        </h2>
        <p className="text-sm font-semibold text-subtle">
          {best
            ? t({
                fr: `Ton meilleur certificat : ${String(best.wpm)} mpm à ${String(best.accuracy)} %, niveau ${levelOf(best.wpm).name.fr}.`,
                en: `Your best certificate: ${String(best.wpm)} wpm at ${String(best.accuracy)}%, ${levelOf(best.wpm).name.en} level.`,
              })
            : t({
                fr: "Une minute pour obtenir ton certificat imprimable, avec ta vitesse et ton niveau.",
                en: "One minute to earn your printable certificate, with your speed and level.",
              })}
        </p>
      </div>
      <a
        href={hrefFor("certificate")}
        className="flex min-h-11 shrink-0 items-center justify-center rounded-2xl bg-accent px-5 text-sm font-extrabold tracking-wide text-on-accent uppercase shadow-[0_4px_0_color-mix(in_oklab,var(--color-accent),black_30%)] hover:brightness-105"
      >
        {best
          ? t({ fr: "Repasser le test", en: "Retake the test" })
          : t({ fr: "Passer le test", en: "Take the test" })}
      </a>
    </section>
  );
}
