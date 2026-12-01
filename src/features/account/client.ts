import type { SupabaseClient } from "@supabase/supabase-js";
import { rawStorage } from "../../shared/storage";
import { accountConfig, AUTH_STORAGE_KEY } from "./config";

let clientPromise: Promise<SupabaseClient> | null = null;

/**
 * Client Supabase, chargé à la demande : la bibliothèque n'est téléchargée
 * que si l'utilisateur se connecte (ou l'est déjà). Le premier écran reste
 * aussi léger qu'avant.
 */
export function loadClient(): Promise<SupabaseClient> {
  if (!accountConfig) {
    return Promise.reject(new Error("Comptes non configurés"));
  }
  const { url, publishableKey } = accountConfig;
  clientPromise ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(url, publishableKey, {
      auth: {
        storage: rawStorage,
        storageKey: AUTH_STORAGE_KEY,
        persistSession: true,
        autoRefreshToken: true,
        // Lien de connexion reçu par e-mail : flux implicite (la session
        // arrive dans le fragment « #access_token=… »). Contrairement au flux
        // PKCE, le lien fonctionne même ouvert dans une autre fenêtre ou un
        // autre navigateur (appli de messagerie, autre appareil).
        flowType: "implicit",
        detectSessionInUrl: true,
      },
    }),
  );
  return clientPromise;
}

/** Une session a déjà été enregistrée sur cet appareil. */
export function hasStoredSession(): boolean {
  return rawStorage.getItem(AUTH_STORAGE_KEY) !== null;
}

/** Paramètres de retour d'un lien de connexion (requête ou fragment). */
function callbackParams(): URLSearchParams {
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash.slice(1);
  // Le fragment sert aussi à la navigation (#/reglages) : on ne lit que la
  // forme « clé=valeur ».
  if (hash.includes("=")) {
    for (const [key, value] of new URLSearchParams(hash))
      params.set(key, value);
  }
  return params;
}

export interface AuthCallback {
  /** Message d'erreur fourni par Supabase (lien expiré, déjà utilisé…). */
  error: string | null;
  /** Lien de réinitialisation du mot de passe. */
  recovery: boolean;
}

/** La page a été ouverte depuis un lien de connexion. */
export function readAuthCallback(): AuthCallback | null {
  const params = callbackParams();
  const recovery = params.get("type") === "recovery";
  // « access_token » : flux implicite ; « code » : ancien flux PKCE (liens
  // envoyés avant le changement).
  if (params.has("access_token") || params.has("code")) {
    return { error: null, recovery };
  }
  const error = params.get("error_description") ?? params.get("error");
  return error === null ? null : { error, recovery };
}

/** Retire les paramètres de connexion de l'adresse (sans recharger). */
export function clearAuthCallback(): void {
  const url = new URL(window.location.href);
  for (const key of [
    "code",
    "error",
    "error_code",
    "error_description",
    "sb",
    "type",
  ]) {
    url.searchParams.delete(key);
  }
  if (url.hash.includes("=")) url.hash = "";
  window.history.replaceState(window.history.state, "", url.toString());
}
