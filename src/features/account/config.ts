/** Paramètres publics du projet Supabase (sans danger côté navigateur). */
export interface AccountConfig {
  url: string;
  publishableKey: string;
}

/**
 * Lit la configuration depuis les variables `VITE_SUPABASE_*`.
 * Sans elles (ex. copie locale sans `.env`), les comptes sont simplement
 * désactivés et l'app fonctionne comme avant, sur l'appareil seul.
 */
export function readAccountConfig(
  env: Readonly<Record<string, string | undefined>>,
): AccountConfig | null {
  const url = env.VITE_SUPABASE_URL?.trim() ?? "";
  const publishableKey = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";
  if (url === "" || publishableKey === "") return null;
  try {
    if (new URL(url).protocol !== "https:") return null;
  } catch {
    return null;
  }
  return { url, publishableKey };
}

export const accountConfig = readAccountConfig(import.meta.env);

/** Clé (sous `frappe.`) où la session de connexion est gardée. */
export const AUTH_STORAGE_KEY = "auth";

/** Adresse e-mail plausible (la vraie vérification est l'e-mail de confirmation). */
export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
