import { useCallback, useEffect, useState } from "react";
import { hrefFor, navigate } from "../../app/routes";
import { accountConfig } from "./config";
import {
  clearAuthCallback,
  hasStoredSession,
  loadClient,
  readAuthCallback,
} from "./client";
import type { Text } from "../../shared/i18n";
import type { AuthResult } from "./auth";
import { cleanName, profileFromUser, type Profile } from "./profile";

export type AccountState =
  /** Comptes non configurés pour cette version de l'app. */
  | { status: "disabled" }
  /** Lecture de la session enregistrée. */
  | { status: "loading" }
  /** `error` : retour d'un lien de connexion qui n'a pas fonctionné. */
  | { status: "signedOut"; error?: Text }
  | ({ status: "signedIn"; email: string; userId: string } & Profile);

/** Délai minimal entre deux relectures du profil sur le serveur. */
const PROFILE_REFRESH_MS = 30_000;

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

/** Adresse où ramènent les liens des e-mails (confirmation, mot de passe). */
function redirectUrl(): string {
  return `${window.location.origin}/`;
}

/**
 * Messages d'erreur chargés seulement en cas d'échec : ils ne pèsent pas sur
 * le démarrage de l'app.
 */
async function explain(error: unknown) {
  const { explainAuthError } = await import("./auth");
  return explainAuthError(error);
}

async function failure(error: unknown): Promise<AuthResult> {
  return { status: "error", ...(await explain(error)) };
}

/**
 * Compte de l'utilisateur : e-mail et mot de passe (Supabase Auth). Les liens
 * reçus par e-mail (confirmation de l'adresse, réinitialisation du mot de
 * passe) ramènent sur l'app, qui ouvre le profil.
 */
export function useAccount() {
  const [state, setState] = useState<AccountState>(initialState);
  // Le client n'est chargé que si une session existe déjà, au retour d'un
  // lien, ou dès que l'utilisateur agit sur son compte.
  const [watching, setWatching] = useState(needsClient);
  // Arrivée par un lien « mot de passe oublié » : choisir le nouveau.
  const [recovery, setRecovery] = useState(
    () => readAuthCallback()?.recovery === true,
  );

  useEffect(() => {
    if (!watching) return;
    // Lu via une fonction : la valeur peut changer pendant les `await`.
    let alive = true;
    const isAlive = () => alive;
    let unsubscribe: (() => void) | undefined;
    const callback = readAuthCallback();
    void loadClient().then(async (client) => {
      if (!isAlive()) return;
      const { data } = client.auth.onAuthStateChange((event, session) => {
        if (event === "PASSWORD_RECOVERY") setRecovery(true);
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
      // La session enregistrée garde le profil du jour de la connexion :
      // relu sur le serveur à l'ouverture et au retour sur l'onglet, pour
      // voir un nom ou une photo changés sur un autre appareil.
      let lastRefresh = 0;
      const refreshProfile = async () => {
        const now = Date.now();
        if (now - lastRefresh < PROFILE_REFRESH_MS) return;
        lastRefresh = now;
        const { data: session } = await client.auth.getSession();
        if (!session.session) return;
        const { data: fresh, error } = await client.auth.getUser();
        if (error || !isAlive()) return;
        const user = fresh.user;
        setState((state) =>
          state.status === "signedIn" && state.userId === user.id
            ? { ...state, ...profileFromUser(user) }
            : state,
        );
      };
      const onVisible = () => {
        if (document.visibilityState === "visible") void refreshProfile();
      };
      document.addEventListener("visibilitychange", onVisible);
      unsubscribe = () => {
        data.subscription.unsubscribe();
        document.removeEventListener("visibilitychange", onVisible);
      };
      void refreshProfile();
      if (!callback) return;
      // Attend la lecture du lien, nettoie l'adresse, puis ouvre le profil :
      // connecté, ou avec l'explication de l'échec.
      const { data: current, error } = await client.auth.getSession();
      clearAuthCallback();
      if (!isAlive()) return;
      navigate(hrefFor("profile"), true);
      const problem = callback.error ?? error?.message;
      if (!current.session) {
        setRecovery(false);
        if (problem) {
          const { message } = await explain(new Error(problem));
          if (isAlive()) setState({ status: "signedOut", error: message });
        }
      }
    });
    return () => {
      alive = false;
      unsubscribe?.();
    };
  }, [watching]);

  /** Crée le compte ; un e-mail demande ensuite de confirmer l'adresse. */
  const signUp = useCallback(
    async (
      name: string,
      email: string,
      password: string,
    ): Promise<AuthResult> => {
      try {
        const client = await loadClient();
        setWatching(true);
        const { data, error } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: cleanName(name) },
            emailRedirectTo: redirectUrl(),
          },
        });
        if (error) return await failure(error);
        // Adresse déjà inscrite : Supabase ne le dit pas directement (pour
        // ne pas révéler les comptes), mais l'utilisateur n'a aucune identité.
        if (data.user?.identities?.length === 0) {
          return await failure(new Error("User already registered"));
        }
        return data.session ? { status: "signedIn" } : { status: "checkEmail" };
      } catch (error) {
        return await failure(error);
      }
    },
    [],
  );

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      try {
        const client = await loadClient();
        setWatching(true);
        const { error } = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        return error ? await failure(error) : { status: "signedIn" };
      } catch (error) {
        return await failure(error);
      }
    },
    [],
  );

  /** Renvoie l'e-mail de confirmation de l'adresse. */
  const resendConfirmation = useCallback(
    async (email: string): Promise<AuthResult> => {
      try {
        const client = await loadClient();
        const { error } = await client.auth.resend({
          type: "signup",
          email: email.trim(),
          options: { emailRedirectTo: redirectUrl() },
        });
        return error ? await failure(error) : { status: "checkEmail" };
      } catch (error) {
        return await failure(error);
      }
    },
    [],
  );

  /** Envoie le lien pour choisir un nouveau mot de passe. */
  const requestPasswordReset = useCallback(
    async (email: string): Promise<AuthResult> => {
      try {
        const client = await loadClient();
        setWatching(true);
        const { error } = await client.auth.resetPasswordForEmail(
          email.trim(),
          { redirectTo: redirectUrl() },
        );
        return error ? await failure(error) : { status: "checkEmail" };
      } catch (error) {
        return await failure(error);
      }
    },
    [],
  );

  /**
   * Nouveau mot de passe. Hors réinitialisation, l'actuel est vérifié
   * d'abord (comme sur les grands services).
   */
  const changePassword = useCallback(
    async (password: string, current?: string): Promise<AuthResult> => {
      try {
        const client = await loadClient();
        if (current !== undefined) {
          const { data } = await client.auth.getSession();
          const email = data.session?.user.email;
          if (!email) return await failure(new Error("no session"));
          const { error } = await client.auth.signInWithPassword({
            email,
            password: current,
          });
          if (error) {
            return /invalid login credentials/i.test(error.message)
              ? {
                  status: "error",
                  message: {
                    fr: "Mot de passe actuel incorrect.",
                    en: "Current password is wrong.",
                  },
                }
              : await failure(error);
          }
        }
        const { error } = await client.auth.updateUser({ password });
        if (error) return await failure(error);
        setRecovery(false);
        return { status: "signedIn" };
      } catch (error) {
        return await failure(error);
      }
    },
    [],
  );

  const cancelRecovery = useCallback(() => {
    setRecovery(false);
  }, []);

  const signOut = useCallback(async () => {
    try {
      const client = await loadClient();
      // « local » : se déconnecte de cet appareil seulement.
      await client.auth.signOut({ scope: "local" });
    } finally {
      setRecovery(false);
      setState({ status: "signedOut" });
    }
  }, []);

  return {
    state,
    recovery,
    signUp,
    signIn,
    resendConfirmation,
    requestPasswordReset,
    changePassword,
    cancelRecovery,
    signOut,
  };
}
