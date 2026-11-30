/**
 * Couche de stockage unique de l'application (localStorage).
 *
 * - Toutes les lectures/écritures passent par ici : un stockage indisponible
 *   (navigation privée, quota dépassé, données corrompues) ne casse jamais
 *   l'application, on retombe simplement sur la valeur par défaut.
 * - Les données structurées sont enveloppées avec un numéro de version
 *   (`{ version, data }`) et migrées automatiquement au chargement.
 */

const PREFIX = "frappe.";

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Stockage plein ou indisponible : on garde l'état en mémoire.
  }
}

function removeRaw(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Rien à faire.
  }
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Accès brut, pour une bibliothèque qui gère elle-même ses données (ex. la
 * session de connexion) : mêmes protections, sous le préfixe `frappe.`.
 */
export const rawStorage = {
  getItem: (name: string): string | null => readRaw(PREFIX + name),
  setItem: (name: string, value: string): void => {
    writeRaw(PREFIX + name, value);
  },
  removeItem: (name: string): void => {
    removeRaw(PREFIX + name);
  },
};

// ---------------------------------------------------------------------------
// Collections versionnées
// ---------------------------------------------------------------------------

export interface CollectionOptions<T> {
  /** Nom court : la clé stockée sera `frappe.<name>`. */
  name: string;
  /** Version actuelle du schéma (entier, commence à 1). */
  version: number;
  defaultValue: () => T;
  /** Valide les données (déjà migrées) ; renvoie `null` si elles sont invalides. */
  parse: (data: unknown) => T | null;
  /** `migrations[n]` transforme des données de la version n en version n + 1. */
  migrations?: Readonly<Record<number, (data: unknown) => unknown>>;
  /** Ancienne clé sans enveloppe, dont le contenu correspond à la version 1. */
  legacyKey?: string;
}

export interface Collection<T> {
  readonly key: string;
  load: () => T;
  save: (value: T) => void;
  clear: () => void;
}

interface Envelope {
  version: number;
  data: unknown;
}

function isEnvelope(value: unknown): value is Envelope {
  return (
    isRecord(value) &&
    Number.isInteger(value.version) &&
    (value.version as number) >= 1 &&
    "data" in value
  );
}

export function createCollection<T>(
  options: CollectionOptions<T>,
): Collection<T> {
  const key = PREFIX + options.name;

  const save = (value: T) => {
    const envelope: Envelope = { version: options.version, data: value };
    writeRaw(key, JSON.stringify(envelope));
  };

  /** Lit l'enveloppe actuelle, ou convertit l'ancienne clé si besoin. */
  const readEnvelope = (): Envelope | null => {
    const raw = readRaw(key);
    if (raw !== null) {
      const parsed = parseJson(raw);
      return isEnvelope(parsed) ? parsed : null;
    }
    if (options.legacyKey === undefined) return null;
    const legacy = readRaw(options.legacyKey);
    if (legacy === null) return null;
    const data = parseJson(legacy);
    return data === undefined ? null : { version: 1, data };
  };

  const load = (): T => {
    const envelope = readEnvelope();
    if (envelope === null) return options.defaultValue();
    // Données écrites par une version plus récente de l'app : on n'y touche pas.
    if (envelope.version > options.version) return options.defaultValue();

    let data = envelope.data;
    for (let v = envelope.version; v < options.version; v++) {
      const migrate = options.migrations?.[v];
      if (!migrate) return options.defaultValue();
      data = migrate(data);
    }

    const value = options.parse(data);
    if (value === null) return options.defaultValue();

    // Réécrit au nouveau format après une migration ou depuis l'ancienne clé.
    if (envelope.version !== options.version || readRaw(key) === null) {
      save(value);
      if (options.legacyKey !== undefined) removeRaw(options.legacyKey);
    }
    return value;
  };

  const clear = () => {
    removeRaw(key);
    if (options.legacyKey !== undefined) removeRaw(options.legacyKey);
  };

  return { key, load, save, clear };
}

// ---------------------------------------------------------------------------
// Préférences simples (chaînes)
// ---------------------------------------------------------------------------

export interface Preference<T extends string> {
  load: () => T;
  save: (value: T) => void;
}

/** Préférence texte stockée telle quelle sous `frappe.<name>`. */
export function createPreference<T extends string>(
  name: string,
  fallback: T,
  isValid: (value: string) => value is T,
): Preference<T> {
  const key = PREFIX + name;
  return {
    load: () => {
      const raw = readRaw(key);
      return raw !== null && isValid(raw) ? raw : fallback;
    },
    save: (value) => {
      writeRaw(key, value);
    },
  };
}
