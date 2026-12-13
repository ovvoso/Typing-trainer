import { useId } from "react";
import { Keyboard } from "lucide-react";
import { Mascot } from "../mascot/Mascot";
import { LAYOUTS } from "../keyboard/layout";
import {
  durationLabel,
  levelOf,
  TEST_SECONDS,
  type Certificate,
} from "./certificate";
import "./certificate.css";
import { INTL_LOCALES, useLocale, useT, type Text } from "../../shared/i18n";

/** Rosette du sceau : 48 pointes autour du centre (120, 116). */
const ROSETTE = Array.from({ length: 48 }, (_, i) => {
  const radius = i % 2 === 0 ? 112 : 100;
  const angle = (Math.PI * 2 * i) / 48;
  return `${(120 + radius * Math.cos(angle)).toFixed(1)},${(116 + radius * Math.sin(angle)).toFixed(1)}`;
}).join(" ");

/** Taille du nom (en `cqw`) : réduite pour qu'un long nom tienne sur une ligne. */
function nameSize(name: string): string {
  return `${String(Math.min(5.25, 150 / Math.max(name.length, 1)))}cqw`;
}

function Corner({ at }: { at: "tl" | "tr" | "bl" | "br" }) {
  return (
    <svg
      className={`cert-corner cert-corner-${at}`}
      viewBox="0 0 54 54"
      aria-hidden="true"
    >
      <path
        d="M4 50 V14 Q4 4 14 4 H50"
        fill="none"
        stroke="#c8930a"
        strokeWidth={3}
      />
      <rect
        x={12}
        y={12}
        width={16}
        height={16}
        rx={4}
        fill="#ffc21a"
        stroke="#9a6c00"
        strokeWidth={1.5}
      />
      <circle cx={38} cy={14} r={2.5} fill="#c8930a" />
      <circle cx={14} cy={38} r={2.5} fill="#c8930a" />
    </svg>
  );
}

/**
 * Le certificat, au format A4 paysage. Identifié par `#certificate` pour
 * l'impression : seul lui sort sur la page (voir index.css). `preview` :
 * certificat pas encore débloqué, marqué « Aperçu » et non imprimable.
 */
export function CertificateCard({
  certificate,
  preview = false,
  track,
}: {
  certificate: Certificate;
  preview?: boolean;
  /** Certificat de parcours métier : nom du parcours réussi. */
  track?: Text;
}) {
  const id = useId();
  const t = useT();
  const locale = useLocale();
  const level = levelOf(certificate.wpm);
  const name = certificate.name || t({ fr: "Anonyme", en: "Anonymous" });
  const layout = LAYOUTS[certificate.layout ?? "azerty"].name;

  return (
    <article
      id={preview ? undefined : "certificate"}
      aria-label={t(
        track
          ? {
              fr: "Certificat de parcours métier",
              en: "Career track certificate",
            }
          : {
              fr: "Certificat de vitesse de frappe",
              en: "Typing speed certificate",
            },
      )}
      className="cert max-w-3xl"
    >
      <div className="cert-sheet">
        <div className="cert-paper">
          <svg className="cert-guilloche" aria-hidden="true">
            <defs>
              <pattern
                id={`${id}-waves`}
                width="56"
                height="28"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M0 14 Q14 0 28 14 T56 14"
                  fill="none"
                  stroke="#e8d7a8"
                />
                <path
                  d="M0 22 Q14 8 28 22 T56 22"
                  fill="none"
                  stroke="#efe2bd"
                  strokeWidth={0.8}
                />
              </pattern>
              <radialGradient id={`${id}-fade`} cx="50%" cy="45%" r="60%">
                <stop offset="0.55" stopColor="#fff" stopOpacity={0} />
                <stop offset="1" stopColor="#fff" />
              </radialGradient>
              <mask id={`${id}-mask`}>
                <rect width="100%" height="100%" fill={`url(#${id}-fade)`} />
              </mask>
            </defs>
            <rect
              width="100%"
              height="100%"
              fill={`url(#${id}-waves)`}
              mask={`url(#${id}-mask)`}
            />
          </svg>
          <div className="cert-frame" />
          {preview && (
            <p className="cert-preview">
              <span aria-hidden="true">
                {t({ fr: "Aperçu", en: "Preview" })}
              </span>
              <span className="sr-only">
                {t({ fr: "Aperçu, non débloqué", en: "Preview, not unlocked" })}
              </span>
            </p>
          )}
          <Corner at="tl" />
          <Corner at="tr" />
          <Corner at="bl" />
          <Corner at="br" />

          <div className="cert-content">
            <p className="cert-brand">
              <span className="cert-key" aria-hidden="true">
                <Keyboard strokeWidth={2.5} />
              </span>
              frappe
            </p>
            <p className="cert-kicker">
              {t({ fr: "Certificat officiel", en: "Official certificate" })}
            </p>
            <h1 className="cert-title">
              {t(
                track
                  ? {
                      fr: "Certificat de parcours métier",
                      en: "Career Track Certificate",
                    }
                  : {
                      fr: "Certificat de vitesse de frappe",
                      en: "Typing Speed Certificate",
                    },
              )}
            </h1>
            <div className="cert-rule" aria-hidden="true">
              <i />
              <svg viewBox="0 0 18 18">
                <path
                  d="M9 0 L11 7 L18 9 L11 11 L9 18 L7 11 L0 9 L7 7Z"
                  fill="#c8930a"
                />
              </svg>
              <i />
            </div>
            <p className="cert-to">
              {t({ fr: "est décerné à", en: "is awarded to" })}
            </p>
            <p className="cert-name" style={{ fontSize: nameSize(name) }}>
              {name}
            </p>
            {track ? (
              <p className="cert-desc">
                {t({
                  fr: "pour avoir réussi l'examen du parcours",
                  en: "for passing the exam of the track",
                })}{" "}
                <strong>{t(track)}</strong>{" "}
                {t({ fr: "au clavier", en: "on the keyboard layout" })}{" "}
                <strong>{layout}</strong>
                {t({
                  fr: ", avec les résultats suivants :",
                  en: ", with the following results:",
                })}
              </p>
            ) : (
              <p className="cert-desc">
                {t({ fr: "pour avoir tapé pendant", en: "for typing for" })}{" "}
                <strong>{t(durationLabel(TEST_SECONDS))}</strong>{" "}
                {t({
                  fr: "un texte français, accents et ponctuation compris, au clavier",
                  en: "a French text, accents and punctuation included, on the keyboard layout",
                })}{" "}
                <strong>{layout}</strong>
                {t({
                  fr: ", avec les résultats suivants :",
                  en: ", with the following results:",
                })}
              </p>
            )}

            <dl className="cert-stats">
              <Stat
                label={t({ fr: "mots par minute", en: "words per minute" })}
                value={String(certificate.wpm)}
              />
              <Stat
                label={t({ fr: "précision", en: "accuracy" })}
                value={String(certificate.accuracy)}
                unit="%"
              />
              <Stat
                label={t({ fr: "niveau atteint", en: "level reached" })}
                value={t(level.name)}
              />
            </dl>

            <div className="cert-foot">
              <div className="cert-sig">
                <p className="cert-sig-value">
                  {new Intl.DateTimeFormat(INTL_LOCALES[locale], {
                    dateStyle: "long",
                  }).format(certificate.date)}
                </p>
                <div className="cert-line" />
                <p className="cert-caption">
                  {t({ fr: "Délivré le", en: "Issued on" })}
                </p>
                <p className="cert-sub">
                  Code <span className="cert-code">{certificate.code}</span>
                </p>
              </div>

              <div className="cert-seal">
                <svg viewBox="0 0 240 240" aria-hidden="true">
                  <defs>
                    <radialGradient id={`${id}-gold`} cx="50%" cy="40%">
                      <stop offset="0" stopColor="#fff1b8" />
                      <stop offset="0.7" stopColor="#f3c843" />
                      <stop offset="1" stopColor="#c8930a" />
                    </radialGradient>
                  </defs>
                  <path
                    d="M70 170 L50 238 L82 222 L98 248 L112 182Z"
                    fill="#c0392b"
                  />
                  <path
                    d="M170 170 L190 238 L158 222 L142 248 L128 182Z"
                    fill="#a93226"
                  />
                  <polygon points={ROSETTE} fill="#c8930a" />
                  <circle
                    cx={120}
                    cy={116}
                    r={94}
                    fill={`url(#${id}-gold)`}
                    stroke="#9a6c00"
                    strokeWidth={2}
                  />
                  <circle
                    cx={120}
                    cy={116}
                    r={84}
                    fill="none"
                    stroke="#9a6c00"
                    strokeDasharray="2 4"
                  />
                </svg>
                <div className="cert-clac">
                  <Mascot mood="wave" />
                </div>
                <p className="cert-level">{t(level.name)}</p>
              </div>

              <div className="cert-sig">
                <p className="cert-sig-value cert-hand" aria-hidden="true">
                  Clac
                </p>
                <div className="cert-line" />
                <p className="cert-caption">Clac</p>
                <p className="cert-sub">
                  {t({ fr: "Coach en chef, frappe", en: "Head coach, frappe" })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

function Stat({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit?: string;
}) {
  return (
    <div className="cert-stat flex flex-col-reverse">
      <dt>{label}</dt>
      <dd>
        {value}
        {unit && <small>{unit}</small>}
      </dd>
    </div>
  );
}
