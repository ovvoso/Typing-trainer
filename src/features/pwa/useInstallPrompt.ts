import { useCallback, useEffect, useState } from "react";

/**
 * Événement `beforeinstallprompt` (Chrome, Edge, Opera…), absent des types DOM
 * standard. https://developer.mozilla.org/docs/Web/API/BeforeInstallPromptEvent
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function isStandalone(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches;
}

export type InstallState =
  /** Déjà ouverte comme application installée. */
  | "installed"
  /** Le navigateur peut afficher sa fenêtre d'installation. */
  | "available"
  /** Installation via le menu du navigateur (Safari, Firefox…) ou impossible. */
  | "manual";

/** Permet de proposer l'installation de l'app depuis l'interface. */
export function useInstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const [installed, setInstalled] = useState(isStandalone);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      // On garde l'événement pour l'utiliser au clic sur « Installer ».
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferred(null);
      setInstalled(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    // L'événement ne peut servir qu'une fois.
    setDeferred(null);
    if (outcome === "accepted") setInstalled(true);
  }, [deferred]);

  const state: InstallState = installed
    ? "installed"
    : deferred
      ? "available"
      : "manual";

  return { state, install };
}
