import { Mascot } from "../mascot/Mascot";
import { LAYOUTS } from "../keyboard/layout";
import { levelOf, type Certificate } from "./certificate";

const DATE = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" });

/** Couleurs fixes (papier) : le certificat est le même à l'écran et imprimé. */
const PAPER = "#fffdf6";
const INK = "#1f2328";
const GOLD = "#c8930a";
const MUTED = "#5b6470";

/**
 * Le certificat, au format paysage. Identifié par `#certificate` pour
 * l'impression : seul lui sort sur la page (voir index.css).
 */
export function CertificateCard({ certificate }: { certificate: Certificate }) {
  const level = levelOf(certificate.wpm);
  return (
    <article
      id="certificate"
      aria-label="Certificat de vitesse de frappe"
      className="relative w-full max-w-3xl overflow-hidden rounded-3xl p-3 shadow-xl"
      style={{ background: GOLD }}
    >
      <div
        className="relative flex flex-col items-center gap-4 rounded-2xl border-4 border-double px-6 py-8 text-center sm:px-12"
        style={{ background: PAPER, color: INK, borderColor: GOLD }}
      >
        <div className="flex items-center gap-2">
          <span
            className="text-sm font-black tracking-[0.3em] uppercase"
            style={{ color: GOLD }}
          >
            frappe
          </span>
        </div>
        <h1 className="text-2xl font-black sm:text-4xl">
          Certificat de vitesse de frappe
        </h1>
        <p className="text-base" style={{ color: MUTED }}>
          décerné à
        </p>
        <p
          className="border-b-2 px-6 pb-1 text-3xl font-black sm:text-4xl"
          style={{ borderColor: GOLD }}
        >
          {certificate.name || "Anonyme"}
        </p>
        <p className="max-w-lg text-base" style={{ color: MUTED }}>
          pour avoir tapé un texte français, accents et ponctuation compris,
          pendant une minute, au clavier{" "}
          {LAYOUTS[certificate.layout ?? "azerty"].name}.
        </p>

        <div className="flex flex-wrap items-stretch justify-center gap-3 sm:gap-6">
          <Figure label="mots par minute" value={String(certificate.wpm)} />
          <Figure
            label="précision"
            value={`${String(certificate.accuracy)} %`}
          />
          <Figure label="niveau" value={level.name} />
        </div>

        <div
          className="flex w-full flex-col items-center justify-between gap-3 pt-2 text-sm sm:flex-row"
          style={{ color: MUTED }}
        >
          <span>Le {DATE.format(certificate.date)}</span>
          <Mascot mood="happy" size={56} className="hidden sm:block" />
          <span className="font-mono font-bold tracking-wider">
            {certificate.code}
          </span>
        </div>
      </div>
    </article>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="flex min-w-28 flex-col items-center rounded-2xl border-2 px-4 py-2"
      style={{ borderColor: GOLD }}
    >
      <span className="text-3xl font-black tabular-nums sm:text-4xl">
        {value}
      </span>
      <span
        className="text-xs font-bold tracking-wider uppercase"
        style={{ color: MUTED }}
      >
        {label}
      </span>
    </div>
  );
}
