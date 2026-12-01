import { Cloud, LogIn } from "lucide-react";
import type { AccountState } from "./useAccount";

/** Pastille avec l'initiale du compte. */
export function Avatar({ email, size = 40 }: { email: string; size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.45 }}
      className="flex shrink-0 items-center justify-center rounded-full bg-info font-black text-white uppercase"
    >
      {email.charAt(0)}
    </span>
  );
}

/**
 * Accès au compte (barre latérale ou barre du haut) : avatar si connecté,
 * sinon invitation à se connecter. Mène à Réglages → Compte.
 */
export function AccountChip({
  state,
  expanded = false,
}: {
  state: AccountState;
  /** Affiche aussi le libellé (barre latérale large). */
  expanded?: boolean;
}) {
  if (state.status === "disabled" || state.status === "loading") return null;
  const signedIn = state.status === "signedIn";
  const label = signedIn ? state.email : "Se connecter";
  return (
    <a
      href="#/reglages"
      title={signedIn ? `Compte : ${state.email}` : "Se connecter"}
      aria-label={signedIn ? `Compte : ${state.email}` : "Se connecter"}
      className="flex min-h-11 items-center justify-center gap-3 rounded-2xl px-2 font-bold text-subtle transition-colors hover:bg-surface hover:text-text lg:justify-start"
    >
      {signedIn ? (
        <Avatar email={state.email} size={36} />
      ) : (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-border">
          <LogIn size={18} aria-hidden="true" />
        </span>
      )}
      {expanded && (
        <span className="hidden truncate text-sm lg:inline">{label}</span>
      )}
    </a>
  );
}

/** Invitation à créer un compte (colonne de droite, si déconnecté). */
export function AccountPromo({ state }: { state: AccountState }) {
  if (state.status !== "signedOut") return null;
  return (
    <section className="flex flex-col gap-4 rounded-3xl border-2 border-border bg-surface p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-info text-white">
          <Cloud size={26} aria-hidden="true" />
        </span>
        <h2 className="text-lg leading-tight font-extrabold text-text">
          Garde tes progrès partout
        </h2>
      </div>
      <p className="text-sm text-subtle">
        Connecte-toi pour retrouver ta série et tes leçons sur tous tes
        appareils.
      </p>
      <a
        href="#/reglages"
        className="press flex min-h-11 items-center justify-center rounded-2xl bg-info px-4 text-sm font-extrabold tracking-wide text-white uppercase [--press:color-mix(in_oklab,var(--color-info),black_30%)]"
      >
        Se connecter
      </a>
    </section>
  );
}
