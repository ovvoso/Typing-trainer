import { useCallback, useEffect, useState } from "react";
import { hrefFor, navigate } from "../../app/routes";
import { accountConfig } from "./config";
import {
  clearAuthCallback,
  hasStoredSession,
  loadClient,
  readAuthCallback,
} from "./client";
import { cleanName, profileFromUser, type Profile } from "./profile";

export type AccountState =
  /** Comptes non configurés pour cette version de l'app. */
  | { status: "disabled" }
  /** Lecture de la session enregistrée. */
  | { status: "loading" }
  /** `error` : retour d'un lien de connexion qui n'a pas fonctionné. */
  | { status: "signedOut"; error?: string }
  | ({ status: "signedIn"; email: string; userId: string } & Profile);

/** Le client doit être chargé : session existante ou retour d'un lien. */
function needsClient(): boolean {
  return (
    accountConfig !== null &&
    (hasStoredSession() || readAuthCallback() !== null)
  );
}

function initialState(): AccountState {
  if (!accountConfig) return { status: "disabled" };
  return needsClient() ? { status: "loading" } : { status: "signedOut" };
}

/** Message d'erreur lisible pour l'utilisateur. */
function explain(error: unknown): string {
  if (!navigator.onLine) return "Pas de connexion internet.";
  const message = error instanceof Error ? error.message : "";
  if (/code verifier|code_verifier/i.test(message)) {
    return "Ouvre le lien dans le navigateur où tu as demandé la connexion.";
  }
  if (/expired|invalid/i.test(message)) {
    return "Code ou lien incorrect ou expiré. Demande un nouvel e-mail.";
  }
  if (/rate limit|too many/i.test(message)) {
    return "Trop de demandes. Réessaie dans quelques minutes.";
  }
  return "Une erreur est survenue. Réessaie.";
}

/**
 * Compte de l'utilisateur : connexion sans mot de passe, par e-mail. L'e-mail
 * contient un code à saisir (modèle personnalisé) ou un lien de connexion
 * (modèle par défaut de Supabase) : les deux fonctionnent.
 */
export function useAccount() {
  const [state, setState] = useState<AccountState>(initialState);
  // Le client n'est chargé que si une session existe déjà (ou au retour
  // d'un lien de connexion).
  const [watching, setWatching] = useState(needsClient);

  useEffect(() => {
    if (!watching) return;
    // Lu via une fonction : la valeur peut changer pendant les `await`.
    let alive = true;
    const isAlive = () => alive;
    let unsubscribe: (() => void) | undefined;
    const callback = readAuthCallback();
    void loadClient().then(async (client) => {
      if (!isAlive()) return;
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        setState(
          session?.user.email
            ? {
                status: "signedIn",
                email: session.user.email,
                userId: session.user.id,
                ...profileFromUser(session.user),
              }
            : { status: "signedOut" },
        );
      });
      unsubscribe = () => {
        data.subscription.unsubscribe();
      };
      if (!callback) return;
      // Attend la lecture du lien, nettoie l'adresse, puis ouvre le profil :
      // connecté, ou avec l'explication de l'échec.
      const { data: current, error } = await client.auth.getSession();
      clearAuthCallback();
      if (isAlive()) navigate(hrefFor("profile"), true);
      const failure = callback.error ?? error?.message;
      if (isAlive() && !current.session && failure) {
        setState({ status: "signedOut", error: explain(new Error(failure)) });
      }
    });
    return () => {
      alive = false;
      unsubscribe?.();
    };
  }, [watching]);

  /**
   * Envoie le lien de connexion ; crée le compte s'il n'existe pas, avec le
   * nom choisi (ignoré si le compte existe déjà).
   */
  const sendCode = useCallback(
    async (email: string, name?: string): Promise<string | null> => {
      const displayName = name === undefined ? "" : cleanName(name);
      try {
        const client = await loadClient();
        const { error } = await client.auth.signInWithOtp({
          email: email.trim(),
          options: {
            shouldCreateUser: true,
            data:
              displayName === "" ? undefined : { display_name: displayName },
            // Le lien de l'e-mail ramène ici.
            emailRedirectTo: `${window.location.origin}/`,
          },
        });
        if (error) return explain(error);
        setWatching(true);
        return null;
      } catch (error) {
        return explain(error);
      }
    },
    [],
  );

  const verifyCode = useCallback(
    async (email: string, code: string): Promise<string | null> => {
      try {
        const client = await loadClient();
        const { error } = await client.auth.verifyOtp({
          email: email.trim(),
          token: code.trim(),
          type: "email",
        });
        return error ? explain(error) : null;
      } catch (error) {
        return explain(error);
      }
    },
    [],
  );

  const signOut = useCallback(async () => {
    try {
      const client = await loadClient();
      // « local » : se déconnecte de cet appareil seulement.
      await client.auth.signOut({ scope: "local" });
    } finally {
      setState({ status: "signedOut" });
    }
  }, []);

  return { state, sendCode, verifyCode, signOut };
}
