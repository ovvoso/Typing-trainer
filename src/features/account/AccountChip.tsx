import type { AccountState } from "./useAccount";

/** Raccourci vers le compte dans l'en-tête (Réglages → Compte). */
export function AccountChip({ state }: { state: AccountState }) {
  if (state.status === "disabled" || state.status === "loading") return null;
  const signedIn = state.status === "signedIn";
  return (
    <a
      href="#/reglages"
      title={signedIn ? `Connecté : ${state.email}` : "Se connecter"}
      className="flex items-center gap-2 rounded-md bg-surface px-3 py-1.5 text-sm whitespace-nowrap text-subtle transition-colors hover:text-text"
    >
      {signedIn ? (
        <span
          aria-label={`Compte ${state.email}`}
          className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs text-bg uppercase"
        >
          {state.email.charAt(0)}
        </span>
      ) : (
        "Se connecter"
      )}
    </a>
  );
}
