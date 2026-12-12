import { useEffect } from "react";
import { createPreference } from "../../shared/storage";
import { loadClient } from "../account/client";
import type { AccountState } from "../account/useAccount";
import type { UserData } from "../sync/userData";

/**
 * L'appareil suit au moins une classe : seulement alors ses chiffres sont
 * envoyés (aucune requête pour les autres). Mis à jour en rejoignant ou en
 * quittant une classe, et à chaque lecture de la liste des classes.
 */
export const classMemberPreference = createPreference(
  "class-member",
  "false",
  (value): value is "true" | "false" => value === "true" || value === "false",
);

/**
 * Code d'une invitation ouverte avant la connexion : il attend sur
 * l'appareil, et remplit le formulaire une fois le compte connecté.
 */
export const pendingJoinPreference = createPreference(
  "class-join",
  "",
  (value): value is string => value === "" || /^[2-9A-HJ-NP-Z]{8}$/.test(value),
);

/** Délai avant l'envoi : plusieurs parties d'affilée ne font qu'un envoi. */
const DELAY_MS = 5000;

/**
 * Envoie les chiffres de l'élève (vitesse, précision, leçons, temps de la
 * semaine…) à ses classes après chaque changement de ses progrès. Le code
 * du Plan Classe n'est chargé qu'à ce moment-là.
 */
export function useClassSync(
  account: AccountState,
  data: Pick<UserData, "history" | "lessons" | "daily" | "rewards" | "heatmap">,
): void {
  const signedIn = account.status === "signedIn";
  const name = signedIn ? account.name : "";
  const avatarUrl = signedIn ? account.avatarUrl : null;
  const { history, lessons, daily, rewards, heatmap } = data;

  const userId = signedIn ? account.userId : "";

  useEffect(() => {
    if (!signedIn || classMemberPreference.load() !== "true") return;
    const timer = setTimeout(() => {
      void (async () => {
        const [client, api, classes] = await Promise.all([
          loadClient(),
          import("./api"),
          import("./classes"),
        ]);
        const count = await api.syncStats(
          client,
          { name, avatarUrl },
          classes.studentStats(
            { history, lessons, daily, rewards, heatmap },
            Date.now(),
          ),
        );
        if (count === 0) {
          classMemberPreference.save("false");
          (await import("./homework")).clearHomework();
          return;
        }
        // Devoirs : ceux que cette partie a peut-être validés.
        const { refreshHomework } = await import("./homeworkSync");
        await refreshHomework(client, userId, { history, lessons });
      })()
        // Hors ligne, ou Plan Classe pas encore activé : nouvel essai à la
        // prochaine partie.
        .catch(() => undefined);
    }, DELAY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [
    signedIn,
    userId,
    name,
    avatarUrl,
    history,
    lessons,
    daily,
    rewards,
    heatmap,
  ]);
}
