import { useEffect, useState } from "react";
import { useSyncStatus, type SyncStatus } from "./status";

/** « Synchronisé » reste affiché ce temps, puis s'efface. */
const SYNCED_VISIBLE_MS = 3000;

function describe({ phase, lastSyncedAt }: SyncStatus): string | null {
  switch (phase) {
    case "off":
      return null;
    case "syncing":
      return "Synchronisation…";
    case "synced":
      return lastSyncedAt === null ? null : "Synchronisé";
    case "offline":
      return "Hors ligne : tes progrès seront envoyés au retour du réseau.";
    case "error":
      return "Synchronisation impossible pour l'instant, nouvel essai bientôt.";
    case "outdated":
      return "Ce compte a servi avec une version plus récente de l'app : recharge la page pour la mettre à jour.";
  }
}

/**
 * État de la synchronisation des progrès, sous le compte connecté :
 * « Synchronisation… », puis « Synchronisé » quelques secondes. Les
 * problèmes (hors ligne, erreur) restent affichés.
 */
export function SyncStatusLine() {
  const status = useSyncStatus();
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
      {text}
    </span>
  );
}
