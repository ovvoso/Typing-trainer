import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowLeft,
  Camera,
  Crown,
  Check,
  Flame,
  Gauge,
  GraduationCap,
  KeyRound,
  LogOut,
  MonitorSmartphone,
  Pencil,
  Star,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { goBack, hrefFor } from "../../app/routes";
import { Button } from "../../shared/ui/Button";
import { IconTile } from "../../shared/ui/IconTile";
import { List, ListRow } from "../../shared/ui/List";
import { Stat } from "../../shared/ui/Stat";
import type { LessonProgress } from "../lessons/progress";
import { bestWpm, type RunResult } from "../stats/history";
import { BadgesPreview } from "../rewards/BadgesSection";
import { WardrobeLink } from "../mascot/WardrobeLink";
import { LevelCard } from "../rewards/LevelCard";
import { SyncStatusLine } from "../sync/SyncStatusLine";
import { Avatar } from "./Avatar";
import {
  cleanName,
  deleteAccount,
  NAME_MAX_LENGTH,
  removeAvatar,
  resizeAvatar,
  saveAvatar,
  saveName,
  signOutEverywhere,
} from "./profile";
import { useT, type Text } from "../../shared/i18n";
import { AUTH_TEXTS, type AuthMode } from "./auth";
import { AuthForm } from "./AuthForm";
import { NewPasswordForm } from "./NewPasswordForm";
import type { useAccount } from "./useAccount";

type Account = ReturnType<typeof useAccount>;
type SignedIn = Extract<Account["state"], { status: "signedIn" }>;

interface Props {
  account: Account;
  progress: LessonProgress;
  history: readonly RunResult[];
  streak: number;
  xp: number;
  /** Abonné frappe Pro. */
  pro: boolean;
  /** Hors connexion : ouvrir le formulaire de connexion plutôt que l'inscription. */
  signIn?: boolean;
}

const INPUT =
  "min-h-12 rounded-2xl border-2 border-border bg-bg px-4 text-lg font-bold text-text outline-none placeholder:text-subtle focus:border-accent";

/** Message d'erreur lisible pour une action du profil. */
function explain(error: unknown): Text {
  if (!navigator.onLine) {
    return { fr: "Pas de connexion internet.", en: "No internet connection." };
  }
  const message = error instanceof Error ? error.message : "";
  if (/payload too large|exceeded the maximum/i.test(message)) {
    return { fr: "Image trop lourde.", en: "Image too large." };
  }
  return {
    fr: "Une erreur est survenue. Réessaie.",
    en: "Something went wrong. Try again.",
  };
}

/** Page Profil : connexion, ou photo, nom, chiffres clés et sécurité du compte. */
export function ProfilePage({
  account,
  progress,
  history,
  streak,
  xp,
  pro,
  signIn = false,
}: Props) {
  const { state } = account;

  return (
    <div className="flex flex-col gap-4">
      <BackToSettings />
      {state.status === "signedIn" ? (
        <SignedInProfile
          state={state}
          account={account}
          onSignOut={() => {
            void account.signOut();
          }}
          progress={progress}
          history={history}
          streak={streak}
          xp={xp}
          pro={pro}
        />
      ) : (
        <SignedOutProfile
          account={account}
          initialMode={signIn ? "signin" : "signup"}
        />
      )}
    </div>
  );
}

/** Le profil s'ouvre depuis les réglages : retour vers eux. */
function BackToSettings() {
  const t = useT();
  return (
    <Button
      variant="ghost"
      className="self-start !px-2"
      onClick={() => {
        goBack(hrefFor("settings"));
      }}
      icon={<ArrowLeft size={22} strokeWidth={2.5} aria-hidden="true" />}
    >
      {t({ fr: "Réglages", en: "Settings" })}
    </Button>
  );
}

/** Hors connexion : créer son profil, se connecter ou retrouver l'accès. */
function SignedOutProfile({
  account,
  initialMode,
}: {
  account: Account;
  initialMode: AuthMode;
}) {
  const t = useT();
  const { state } = account;
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const texts = AUTH_TEXTS[mode];

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-6 py-6 text-center">
      <span className="flex size-24 items-center justify-center rounded-full bg-info/15 text-info">
        {mode === "forgot" ? (
          <KeyRound size={48} aria-hidden="true" />
        ) : (
          <UserRound size={48} aria-hidden="true" />
        )}
      </span>
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-black text-text">{t(texts.title)}</h1>
        <p className="text-base text-subtle">{t(texts.intro)}</p>
      </div>
      {state.status === "disabled" ? (
        <p className="font-bold text-subtle">
          {t({
            fr: "Les comptes arrivent bientôt.",
            en: "Accounts are coming soon.",
          })}
        </p>
      ) : state.status === "loading" ? (
        <p className="font-bold text-subtle">
          {t({ fr: "Connexion…", en: "Signing in…" })}
        </p>
      ) : (
        <div className="flex w-full flex-col gap-5 text-left">
          {state.status === "signedOut" && state.error && (
            <p
              role="alert"
              className="rounded-2xl border-2 border-error/50 bg-error/10 p-3 text-sm font-semibold text-error"
            >
              {t(state.error)}
            </p>
          )}
          <AuthForm
            account={account}
            mode={mode}
            onModeChange={setMode}
            id="profile"
          />
        </div>
      )}
    </div>
  );
}

function SignedInProfile({
  state,
  account,
  onSignOut,
  progress,
  history,
  streak,
  xp,
  pro,
}: {
  state: SignedIn;
  account: Account;
  onSignOut: () => void;
  progress: LessonProgress;
  history: readonly RunResult[];
  streak: number;
  xp: number;
  pro: boolean;
}) {
  const t = useT();
  const stats = Object.values(progress);
  const stars = stats.reduce((sum, s) => sum + s.stars, 0);
  const passed = stats.filter((s) => s.passed).length;
  const best = Math.max(bestWpm(history), ...stats.map((s) => s.bestWpm));
  const [notice, setNotice] = useState<Text | null>(null);

  return (
    <div className="flex flex-col gap-8">
      {account.recovery && (
        <section
          aria-labelledby="recovery-title"
          className="flex flex-col gap-4 rounded-3xl border-2 border-accent bg-surface p-6"
        >
          <div className="flex items-center gap-3">
            <KeyRound size={28} aria-hidden="true" className="text-accent" />
            <h1 id="recovery-title" className="text-2xl font-black text-text">
              {t({
                fr: "Choisis ton nouveau mot de passe",
                en: "Choose your new password",
              })}
            </h1>
          </div>
          <NewPasswordForm
            id="recovery"
            askCurrent={false}
            onSubmit={account.changePassword}
            onDone={() => {
              setNotice({
                fr: "Mot de passe enregistré.",
                en: "Password saved.",
              });
            }}
            onCancel={account.cancelRecovery}
          />
        </section>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-2xl border-2 border-success/50 bg-success/10 p-3 font-bold text-success"
        >
          {t(notice)}
        </p>
      )}

      <ProfileHeader state={state} pro={pro} />

      <LevelCard xp={xp} />

      <WardrobeLink />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label={t({ fr: "étoiles", en: "stars" })}
          value={stars}
          icon={<Star size={28} className="fill-accent text-accent" />}
        />
        <Stat
          label={t({ fr: "leçons validées", en: "lessons passed" })}
          value={passed}
          icon={<GraduationCap size={28} className="text-success" />}
        />
        <Stat
          label={
            streak > 1
              ? t({ fr: "jours de série", en: "day streak" })
              : t({ fr: "jour de série", en: "day streak" })
          }
          value={streak}
          icon={<Flame size={28} className="fill-streak text-streak" />}
        />
        <Stat
          label={t({ fr: "record (mpm)", en: "best (wpm)" })}
          value={best}
          icon={<Gauge size={28} className="text-info" />}
        />
      </section>

      <BadgesPreview />

      <List label={t({ fr: "Connexion", en: "Sign-in" })}>
        <PasswordRow onSubmit={account.changePassword} />
        <ListRow
          icon={
            <IconTile color="bg-info">
              <LogOut size={22} />
            </IconTile>
          }
          title={t({ fr: "Se déconnecter", en: "Sign out" })}
          detail={t({
            fr: "Tes progrès restent sur cet appareil.",
            en: "Your progress stays on this device.",
          })}
          control={
            <Button variant="secondary" onClick={onSignOut}>
              {t({ fr: "Déconnexion", en: "Sign out" })}
            </Button>
          }
        />
        <SignOutEverywhereRow />
      </List>

      <List label={t({ fr: "Zone sensible", en: "Danger zone" })}>
        <DeleteAccountRow userId={state.userId} />
      </List>
    </div>
  );
}

/** Photo (modifiable), nom (modifiable), e-mail et état de la synchro. */
function ProfileHeader({ state, pro }: { state: SignedIn; pro: boolean }) {
  const t = useT();
  const fileInput = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(state.name);
  const [busy, setBusy] = useState<"photo" | "name" | null>(null);
  const [error, setError] = useState<Text | null>(null);

  const run = async (kind: "photo" | "name", action: () => Promise<void>) => {
    setBusy(kind);
    setError(null);
    try {
      await action();
      return true;
    } catch (e) {
      setError(explain(e));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError({
        fr: "Choisis une image (JPEG, PNG, WebP…).",
        en: "Choose an image (JPEG, PNG, WebP…).",
      });
      return;
    }
    await run("photo", async () => {
      await saveAvatar(state.userId, await resizeAvatar(file));
    });
  };

  const onName = async (e: FormEvent) => {
    e.preventDefault();
    const clean = cleanName(name);
    if (clean === "") {
      setError({
        fr: "Le nom ne peut pas être vide.",
        en: "The name cannot be empty.",
      });
      return;
    }
    if (await run("name", () => saveName(clean))) setEditing(false);
  };

  return (
    <section className="flex flex-col items-center gap-5 rounded-3xl border-2 border-border bg-surface p-6 text-center sm:flex-row sm:text-left">
      <div className="relative shrink-0">
        <span className={busy === "photo" ? "animate-pulse" : ""}>
          <Avatar
            name={state.name}
            url={state.avatarUrl}
            size={112}
            pro={pro}
          />
        </span>
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={busy !== null}
          aria-label={t({
            fr: "Changer la photo de profil",
            en: "Change profile photo",
          })}
          title={t({ fr: "Changer la photo", en: "Change photo" })}
          className="press absolute right-0 bottom-0 flex size-10 items-center justify-center rounded-full bg-info text-white [--press:color-mix(in_oklab,var(--color-info),black_30%)] disabled:opacity-60"
        >
          <Camera size={20} aria-hidden="true" />
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            void onPhoto(e);
          }}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {editing ? (
          <form
            onSubmit={(e) => {
              void onName(e);
            }}
            className="flex flex-wrap items-center justify-center gap-2 sm:justify-start"
          >
            <label htmlFor="profile-name" className="sr-only">
              {t({ fr: "Nom affiché", en: "Display name" })}
            </label>
            <input
              id="profile-name"
              value={name}
              maxLength={NAME_MAX_LENGTH}
              autoComplete="nickname"
              autoFocus
              onChange={(e) => {
                setName(e.target.value);
              }}
              className={`${INPUT} min-w-48 flex-1`}
            />
            <Button
              type="submit"
              disabled={busy !== null}
              aria-label={t({ fr: "Enregistrer le nom", en: "Save name" })}
              icon={<Check size={20} aria-hidden="true" />}
            />
            <Button
              variant="ghost"
              aria-label={t({ fr: "Annuler", en: "Cancel" })}
              onClick={() => {
                setName(state.name);
                setEditing(false);
                setError(null);
              }}
              icon={<X size={20} aria-hidden="true" />}
            />
          </form>
        ) : (
          <div className="flex items-center justify-center gap-2 sm:justify-start">
            <h1 className="truncate text-3xl font-black text-text">
              {state.name}
            </h1>
            {pro && (
              <a
                href={hrefFor("pro")}
                className="flex shrink-0 items-center gap-1 rounded-full bg-[#ffc21a] px-2.5 py-0.5 text-xs font-black tracking-wider text-[#5c3d00] uppercase"
              >
                <Crown size={14} aria-hidden="true" fill="currentColor" />
                Pro
              </a>
            )}
            <Button
              variant="ghost"
              className="!px-2"
              aria-label={t({ fr: "Modifier le nom", en: "Edit name" })}
              title={t({ fr: "Modifier le nom", en: "Edit name" })}
              onClick={() => {
                setName(state.name);
                setEditing(true);
              }}
              icon={<Pencil size={20} aria-hidden="true" />}
            />
          </div>
        )}
        <span className="truncate text-subtle">{state.email}</span>
        {!state.named && !editing && (
          <button
            type="button"
            onClick={() => {
              setName("");
              setEditing(true);
            }}
            className="self-center text-sm font-bold text-info-ink underline-offset-4 hover:underline sm:self-start"
          >
            {t({
              fr: "Choisis le nom ou le pseudo qu'on verra sur frappe",
              en: "Choose the name or nickname people will see on frappe",
            })}
          </button>
        )}
        <span className="text-sm text-subtle">
          <SyncStatusLine />
        </span>
        {state.avatarUrl !== null && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => {
              void run("photo", () => removeAvatar(state.userId));
            }}
            className="self-center text-sm font-bold text-subtle underline-offset-4 hover:text-text hover:underline sm:self-start"
          >
            {t({ fr: "Retirer la photo", en: "Remove photo" })}
          </button>
        )}
        {error && (
          <p role="alert" className="text-sm font-semibold text-error">
            {t(error)}
          </p>
        )}
      </div>
    </section>
  );
}

/** Changer de mot de passe (l'actuel est demandé). */
function PasswordRow({ onSubmit }: { onSubmit: Account["changePassword"] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <ListRow
      icon={
        <IconTile color="bg-accent">
          <KeyRound size={22} />
        </IconTile>
      }
      title={t({ fr: "Mot de passe", en: "Password" })}
      detail={
        done ? (
          <span role="status" className="font-bold text-success">
            {t({ fr: "Mot de passe modifié.", en: "Password changed." })}
          </span>
        ) : (
          t({
            fr: "Pas encore de mot de passe ? Déconnecte-toi, puis « Mot de passe oublié ».",
            en: "No password yet? Sign out, then use “Forgot password”.",
          })
        )
      }
      control={
        !open && (
          <Button
            variant="secondary"
            onClick={() => {
              setOpen(true);
              setDone(false);
            }}
          >
            {t({ fr: "Modifier", en: "Change" })}
          </Button>
        )
      }
    >
      {open && (
        <NewPasswordForm
          id="change-password"
          askCurrent
          onSubmit={onSubmit}
          onDone={() => {
            setOpen(false);
            setDone(true);
          }}
          onCancel={() => {
            setOpen(false);
          }}
        />
      )}
    </ListRow>
  );
}

function SignOutEverywhereRow() {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Text | null>(null);
  return (
    <ListRow
      icon={
        <IconTile color="bg-purple">
          <MonitorSmartphone size={22} />
        </IconTile>
      }
      title={t({
        fr: "Déconnecter tous les appareils",
        en: "Sign out of all devices",
      })}
      detail={t(
        error ?? {
          fr: "Utile si tu t'es connecté sur un appareil qui n'est pas à toi.",
          en: "Useful if you signed in on a device that is not yours.",
        },
      )}
      control={
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            setError(null);
            signOutEverywhere().catch((e: unknown) => {
              setError(explain(e));
              setBusy(false);
            });
          }}
        >
          {busy ? "…" : t({ fr: "Partout", en: "Everywhere" })}
        </Button>
      }
    />
  );
}

function DeleteAccountRow({ userId }: { userId: string }) {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Text | null>(null);

  return (
    <ListRow
      icon={
        <IconTile color="bg-error">
          <Trash2 size={22} />
        </IconTile>
      }
      title={t({ fr: "Supprimer mon compte", en: "Delete my account" })}
      detail={t({
        fr: "Efface ton profil et tes données en ligne, définitivement.",
        en: "Permanently erases your profile and your online data.",
      })}
      control={
        !confirming && (
          <Button
            variant="secondary"
            onClick={() => {
              setConfirming(true);
            }}
          >
            {t({ fr: "Supprimer", en: "Delete" })}
          </Button>
        )
      }
    >
      {confirming && (
        <div className="flex flex-col gap-3 rounded-2xl border-2 border-error/50 bg-error/10 p-4">
          <p className="font-bold text-text">
            {t({
              fr: "Ton compte, ta photo et tes progrès en ligne seront supprimés. Cette action est irréversible. Les progrès gardés sur cet appareil y restent.",
              en: "Your account, photo and online progress will be deleted. This cannot be undone. Progress kept on this device stays here.",
            })}
          </p>
          {error && (
            <p role="alert" className="text-sm font-semibold text-error">
              {t(error)}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              variant="danger"
              disabled={busy}
              icon={<Trash2 size={18} aria-hidden="true" />}
              onClick={() => {
                setBusy(true);
                setError(null);
                deleteAccount(userId).catch((e: unknown) => {
                  setError(explain(e));
                  setBusy(false);
                });
              }}
            >
              {busy
                ? t({ fr: "Suppression…", en: "Deleting…" })
                : t({ fr: "Supprimer définitivement", en: "Delete forever" })}
            </Button>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setConfirming(false);
                setError(null);
              }}
            >
              {t({ fr: "Annuler", en: "Cancel" })}
            </Button>
          </div>
        </div>
      )}
    </ListRow>
  );
}
