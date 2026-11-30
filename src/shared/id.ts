import { createPreference } from "./storage";

/**
 * Identifiant aléatoire unique (UUID v4).
 * `crypto.randomUUID` n'existe qu'en contexte sécurisé (HTTPS, localhost) :
 * ailleurs (ex. accès par l'IP du réseau local), on le construit à la main.
 */
export function newId(): string {
  const maybe: Partial<Pick<Crypto, "randomUUID">> = crypto;
  const randomUUID = maybe.randomUUID?.bind(crypto);
  if (randomUUID) return randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40; // version 4
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80; // variante RFC 4122
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
  return [
    hex.slice(0, 4).join(""),
    hex.slice(4, 6).join(""),
    hex.slice(6, 8).join(""),
    hex.slice(8, 10).join(""),
    hex.slice(10).join(""),
  ].join("-");
}

const devicePreference = createPreference(
  "device",
  "",
  (value): value is string => value.length > 0,
);

let cachedDeviceId: string | null = null;

/**
 * Identifiant de cet appareil (navigateur), créé au premier appel.
 * Chaque appareil tient ses propres compteurs (temps du jour, erreurs par
 * touche) : la fusion de deux appareils prend le maximum de chaque compteur,
 * ce qui ne compte jamais deux fois la même frappe.
 */
export function deviceId(): string {
  if (cachedDeviceId !== null) return cachedDeviceId;
  let id = devicePreference.load();
  if (id === "") {
    id = newId();
    devicePreference.save(id);
  }
  cachedDeviceId = id;
  return id;
}
