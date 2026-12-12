import { ChevronRight, LogOut, UserRound } from "lucide-react";
import { useT } from "../../shared/i18n";
import { usePopover } from "../../shared/usePopover";
import { Avatar } from "./Avatar";
import type { AccountState } from "./useAccount";

export const PROFILE_HREF = "#/profil";
/** Profil ouvert sur le formulaire de connexion (compte existant). */
export const SIGN_IN_HREF = "#/connexion";

interface Props {
  state: AccountState;
  onSignOut: () => void;
  /** Abonné frappe Pro (couronne sur la photo). */
  pro?: boolean;
  /** Affiche aussi le nom (barre latérale large). */
  expanded?: boolean;
  /** Le menu s'ouvre au-dessus (bas de la barre latérale) ou en dessous. */
  placement?: "up" | "down";
}

const ITEM =
  "flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 text-left font-bold text-text transition-colors hover:bg-border/40";

/**
 * Compte dans la navigation : photo et nom, avec un menu (profil,
 * déconnexion). Déconnecté : accès à la connexion.
 */
export function AccountMenu({
  state,
  onSignOut,
  pro = false,
  expanded = false,
  placement = "down",
}: Props) {
  const t = useT();
  const { open, setOpen, ref } = usePopover<HTMLDivElement>();
  if (state.status === "disabled") return null;
  const signIn = t({ fr: "Se connecter", en: "Sign in" });
  if (state.status === "loading") {
    return (
      <span
        aria-hidden="true"
        className="mx-auto h-9 w-9 animate-pulse rounded-full bg-border lg:mx-2"
      />
    );
  }

  if (state.status === "signedOut") {
    return (
      <a
        href={SIGN_IN_HREF}
        aria-label={signIn}
        title={signIn}
        className="flex min-h-11 items-center justify-center gap-3 rounded-2xl px-2 font-bold text-subtle transition-colors hover:bg-surface hover:text-text lg:justify-start"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-border">
          <UserRound size={20} aria-hidden="true" />
        </span>
        {expanded && <span className="hidden text-sm lg:inline">{signIn}</span>}
      </a>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
        }}
        aria-label={`${t({ fr: "Compte de", en: "Account of" })} ${state.name}${pro ? " (Pro)" : ""}`}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-center gap-3 rounded-2xl px-2 font-bold text-text transition-colors hover:bg-surface lg:justify-start"
      >
        <Avatar name={state.name} url={state.avatarUrl} size={36} pro={pro} />
        {expanded && (
          <span className="hidden min-w-0 truncate text-sm lg:inline">
            {state.name}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t({ fr: "Compte", en: "Account" })}
          className={`absolute z-30 w-72 rounded-3xl border-2 border-border bg-surface p-3 shadow-2xl ${
            placement === "up"
              ? "bottom-full left-0 mb-2"
              : "top-full right-0 mt-2"
          }`}
        >
          <div className="flex items-center gap-3 px-2 pt-1 pb-3">
            <Avatar
              name={state.name}
              url={state.avatarUrl}
              size={48}
              pro={pro}
            />
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-extrabold text-text">
                {state.name}
              </span>
              <span className="truncate text-sm text-subtle">
                {state.email}
              </span>
            </div>
          </div>
          <a
            role="menuitem"
            href={PROFILE_HREF}
            className={ITEM}
            onClick={() => {
              setOpen(false);
            }}
          >
            <UserRound size={20} aria-hidden="true" className="text-info" />
            {t({ fr: "Mon profil", en: "My profile" })}
          </a>
          <button
            type="button"
            role="menuitem"
            className={ITEM}
            onClick={() => {
              setOpen(false);
              onSignOut();
            }}
          >
            <LogOut size={20} aria-hidden="true" className="text-error" />
            {t({ fr: "Se déconnecter", en: "Sign out" })}
          </button>
        </div>
      )}
    </div>
  );
}

/** Ligne « Profil » des réglages : mène à la page Profil. */
export function ProfileLink({ state }: { state: AccountState }) {
  const t = useT();
  if (state.status === "disabled") return null;
  const signedIn = state.status === "signedIn";
  return (
    <li>
      <a
        href={PROFILE_HREF}
        className="flex items-center gap-4 p-4 transition-colors hover:bg-border/30 sm:px-5"
      >
        {signedIn ? (
          <Avatar name={state.name} url={state.avatarUrl} size={40} />
        ) : (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-info text-white">
            <UserRound size={22} aria-hidden="true" />
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-bold text-text">
            {signedIn
              ? state.name
              : t({ fr: "Ton profil", en: "Your profile" })}
          </span>
          <span className="truncate text-sm text-subtle">
            {signedIn
              ? state.email
              : t({
                  fr: "Connecte-toi pour retrouver tes progrès partout.",
                  en: "Sign in to find your progress everywhere.",
                })}
          </span>
        </span>
        <ChevronRight size={22} aria-hidden="true" className="text-subtle" />
      </a>
    </li>
  );
}
