import { useEffect, useState } from "react";
import { useSyncStatus, type SyncStatus } from "./status";
import { useT, type Text } from "../../shared/i18n";

/** « Synchronisé » reste affiché ce temps, puis s'efface. */
const SYNCED_VISIBLE_MS = 3000;

function describe({ phase, lastSyncedAt }: SyncStatus): Text | null {
  switch (phase) {
    case "off":
      return null;
    case "syncing":
      return { fr: "Synchronisation…", en: "Syncing…" };
    case "synced":
      return lastSyncedAt === null ? null : { fr: "Synchronisé", en: "Synced" };
    case "offline":
      return {
        fr: "Hors ligne : tes progrès seront envoyés au retour du réseau.",
        en: "Offline: your progress will be sent when the network is back.",
      };
    case "error":
      return {
        fr: "Synchronisation impossible pour l'instant, nouvel essai bientôt.",
        en: "Sync is not possible right now, trying again soon.",
      };
    case "outdated":
      return {
        fr: "Ce compte a servi avec une version plus récente de l'app : recharge la page pour la mettre à jour.",
        en: "This account was used with a newer version of the app: reload the page to update it.",
      };
  }
}

/**
 * État de la synchronisation des progrès, sous le compte connecté :
 * « Synchronisation… », puis « Synchronisé » quelques secondes. Les
 * problèmes (hors ligne, erreur) restent affichés.
 */
export function SyncStatusLine() {
  const status = useSyncStatus();
  const t = useT();
  // Synchronisation dont le message « Synchronisé » a déjà disparu.
  const [faded, setFaded] = useState<number | null>(null);
  const { phase, lastSyncedAt } = status;

  useEffect(() => {
    if (phase !== "synced" || lastSyncedAt === null) return;
    const timer = window.setTimeout(() => {
      setFaded(lastSyncedAt);
    }, SYNCED_VISIBLE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [phase, lastSyncedAt]);

  const text = describe(status);
  if (text === null || (phase === "synced" && faded === lastSyncedAt)) {
    return null;
  }
  const warn = status.phase === "error" || status.phase === "outdated";
  return (
    <span
      role="status"
      className={`text-sm ${warn ? "font-semibold text-error" : "text-subtle"}`}
    >
      {t(text)}
    </span>
  );
}
