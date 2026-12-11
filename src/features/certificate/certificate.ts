import {
  createCollection,
  createPreference,
  isFiniteNumber,
  isRecord,
} from "../../shared/storage";
import { LAYOUTS, type LayoutId } from "../keyboard/layout";
import type { Text } from "../../shared/i18n";

/**
 * Test de vitesse certifié : une minute sur un texte suivi (dictées, fables,
 * citations), avec accents et ponctuation. Au-dessus de 90 % de précision, il
 * donne un certificat imprimable (vitesse, précision, niveau, code unique).
 */

/** Durée du test, en secondes. */
export const TEST_SECONDS = 60;
/** Durée en toutes lettres, pour le certificat (« une minute »). */
export function durationLabel(seconds: number): Text {
  if (seconds % 60 !== 0) {
    return {
      fr: `${String(seconds)} secondes`,
      en: `${String(seconds)} seconds`,
    };
  }
  const minutes = seconds / 60;
  return minutes === 1
    ? { fr: "une minute", en: "one minute" }
    : { fr: `${String(minutes)} minutes`, en: `${String(minutes)} minutes` };
}

/** Précision minimale pour obtenir le certificat. */
export const MIN_ACCURACY = 90;

const BEGINNER = {
  id: "beginner",
  minWpm: 0,
  name: { fr: "Débutant", en: "Beginner" },
} as const;

export type CertificateLevel =
  "beginner" | "intermediate" | "confirmed" | "advanced" | "expert";

/** Niveaux, du plus haut au plus bas : vitesse minimale et nom. */
export const LEVELS: readonly {
  id: CertificateLevel;
  minWpm: number;
  name: Text;
}[] = [
  { id: "expert", minWpm: 70, name: { fr: "Expert", en: "Expert" } },
  { id: "advanced", minWpm: 50, name: { fr: "Avancé", en: "Advanced" } },
  { id: "confirmed", minWpm: 35, name: { fr: "Confirmé", en: "Proficient" } },
  {
    id: "intermediate",
    minWpm: 20,
    name: { fr: "Intermédiaire", en: "Intermediate" },
  },
  BEGINNER,
];

export function levelOf(wpm: number): (typeof LEVELS)[number] {
  return LEVELS.find((level) => wpm >= level.minWpm) ?? BEGINNER;
}

export interface Certificate {
  name: string;
  wpm: number;
  accuracy: number;
  date: number;
  code: string;
  /** Disposition du clavier (absente sur les premiers certificats : AZERTY). */
  layout?: LayoutId;
}

/** Alphabet sans caractères ambigus (0/O, 1/I). */
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/**
 * Code du certificat, calculé à partir de son contenu (FNV-1a) : le même
 * certificat a toujours le même code, et un détail modifié le change.
 */
export function certificateCode(
  c: Pick<Certificate, "name" | "wpm" | "accuracy" | "date" | "layout">,
): string {
  // Sans disposition, le texte est celui des premiers certificats (AZERTY).
  const layout = c.layout && c.layout !== "azerty" ? `|${c.layout}` : "";
  const text = `${c.name.trim().toLowerCase()}|${String(c.wpm)}|${String(c.accuracy)}|${String(c.date)}${layout}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619);
    h2 = Math.imul(h2 ^ c, 2246822519);
  }
  let out = "";
  for (const h of [h1 >>> 0, h2 >>> 0]) {
    let n = h;
    for (let i = 0; i < 4; i++) {
      out += ALPHABET.charAt(n % ALPHABET.length);
      n = Math.floor(n / ALPHABET.length);
    }
  }
  return `FRP-${out.slice(0, 4)}-${out.slice(4)}`;
}

export type TestResult =
  | { valid: true; certificate: Certificate }
  | { valid: false; accuracy: number };

/** Résultat du test : certificat si la précision suffit. */
export function testResult(
  name: string,
  wpm: number,
  accuracy: number,
  date: number,
  layout: LayoutId = "azerty",
): TestResult {
  if (accuracy < MIN_ACCURACY) return { valid: false, accuracy };
  const base = { name: name.trim(), wpm, accuracy, date, layout };
  return { valid: true, certificate: { ...base, code: certificateCode(base) } };
}

// ---------------------------------------------------------------------------
// Meilleur certificat (sur cet appareil)
// ---------------------------------------------------------------------------

export interface CertificateState {
  best: Certificate | null;
}

function isCertificate(value: unknown): value is Certificate {
  return (
    isRecord(value) &&
    typeof value.name === "string" &&
    typeof value.code === "string" &&
    isFiniteNumber(value.wpm) &&
    isFiniteNumber(value.accuracy) &&
    isFiniteNumber(value.date) &&
    (value.layout === undefined ||
      (typeof value.layout === "string" &&
        Object.keys(LAYOUTS).includes(value.layout)))
  );
}

export const certificateStore = createCollection<CertificateState>({
  name: "certificate",
  version: 1,
  defaultValue: () => ({ best: null }),
  parse: (data) => {
    if (!isRecord(data)) return null;
    return { best: isCertificate(data.best) ? data.best : null };
  },
});

/** Garde le meilleur certificat (vitesse, puis précision). */
export function keepBest(
  state: CertificateState,
  certificate: Certificate,
): CertificateState {
  const { best } = state;
  const better =
    !best ||
    certificate.wpm > best.wpm ||
    (certificate.wpm === best.wpm && certificate.accuracy > best.accuracy);
  return better ? { best: certificate } : state;
}

/** Nom inscrit sur le certificat, mémorisé (sans compte connecté). */
export const certificateName = createPreference(
  "certificate-name",
  "",
  (value): value is string => value.length <= 40,
);
