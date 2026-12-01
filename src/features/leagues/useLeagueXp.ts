import { useEffect, useMemo } from "react";
import { loadClient } from "../account/client";
import type { AccountState } from "../account/useAccount";
import type { RewardsState } from "../rewards/rewards";
import { weekXp } from "./leagues";

/** Délai avant l'envoi : plusieurs parties d'affilée ne font qu'un envoi. */
const DELAY_MS = 3000;

/**
 * Envoie l'XP de la semaine au classement après chaque partie (compte
 * connecté, XP non nulle) : le joueur entre dans sa ligue dès sa première
 * partie de la semaine. Le code des ligues n'est chargé qu'à ce moment-là.
 */
export function useLeagueXp(
  account: AccountState,
  rewards: RewardsState,
  now: number,
): void {
  const xp = useMemo(() => weekXp(rewards, now), [rewards, now]);
  const signedIn = account.status === "signedIn";
  const name = signedIn ? account.name : "";
  const avatarUrl = signedIn ? account.avatarUrl : null;

  useEffect(() => {
    if (!signedIn || xp === 0) return;
    const timer = setTimeout(() => {
      void Promise.all([loadClient(), import("./api")])
        .then(([client, { syncLeague }]) =>
          syncLeague(client, { name, avatarUrl }, xp),
        )
        // Hors ligne, ou ligues pas encore activées : la page le dira.
        .catch(() => undefined);
    }, DELAY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [signedIn, name, avatarUrl, xp]);
}
