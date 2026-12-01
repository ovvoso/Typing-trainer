import { useSyncStatus, type SyncStatus } from "./status";

const TIME = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  minute: "2-digit",
});

function describe({ phase, lastSyncedAt }: SyncStatus): string | null {
  switch (phase) {
    case "off":
      return null;
    case "syncing":
      return "Synchronisation…";
    case "synced":
      return lastSyncedAt === null
        ? "Synchronisé"
        : `Synchronisé à ${TIME.format(lastSyncedAt)}`;
    case "offline":
      return "Hors ligne : tes progrès seront envoyés au retour du réseau.";
    case "error":
      return "Synchronisation impossible pour l'instant, nouvel essai bientôt.";
    case "outdated":
      return "Ce compte a servi avec une version plus récente de l'app : recharge la page pour la mettre à jour.";
  }
}

/** État de la synchronisation des progrès, sous le compte connecté. */
export function SyncStatusLine() {
  const status = useSyncStatus();
  const text = describe(status);
  if (text === null) return null;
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
