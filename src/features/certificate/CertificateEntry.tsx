import { useState } from "react";
import { Award } from "lucide-react";
import { hrefFor } from "../../app/routes";
import { certificateStore, levelOf } from "./certificate";

/** Accès au test certifié, avec le meilleur certificat obtenu. */
export function CertificateEntry() {
  const [best] = useState(() => certificateStore.load().best);
  return (
    <section className="flex flex-col gap-4 rounded-3xl border-2 border-accent/50 bg-accent/10 p-5 sm:flex-row sm:items-center">
      <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-on-accent">
        <Award size={32} aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 className="text-lg font-black text-text">
          Test de vitesse certifié
        </h2>
        <p className="text-sm font-semibold text-subtle">
          {best
            ? `Ton meilleur certificat : ${String(best.wpm)} mpm à ${String(best.accuracy)} %, niveau ${levelOf(best.wpm).name}.`
            : "Une minute pour obtenir ton certificat imprimable, avec ta vitesse et ton niveau."}
        </p>
      </div>
      <a
        href={hrefFor("certificate")}
        className="flex min-h-11 shrink-0 items-center justify-center rounded-2xl bg-accent px-5 text-sm font-extrabold tracking-wide text-on-accent uppercase shadow-[0_4px_0_color-mix(in_oklab,var(--color-accent),black_30%)] hover:brightness-105"
      >
        {best ? "Repasser le test" : "Passer le test"}
      </a>
    </section>
  );
}
