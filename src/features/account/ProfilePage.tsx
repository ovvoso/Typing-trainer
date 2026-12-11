import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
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
import { hrefFor } from "../../app/routes";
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
}

const INPUT =
  "min-h-12 rounded-2xl border-2 border-border bg-bg px-4 text-lg font-bold text-text outline-none placeholder:text-subtle focus:border-accent";

/** Message d'erreur lisible pour une action du profil. */
function explain(error: unknown): string {
  if (!navigator.onLine) return "Pas de connexion internet.";
  const message = error instanceof Error ? error.message : "";
  if (/payload too large|exceeded the maximum/i.test(message)) {
    return "Image trop lourde.";
  }
  return "Une erreur est survenue. Réessaie.";
}

/** Page Profil : connexion, ou photo, nom, chiffres clés et sécurité du compte. */
export function ProfilePage({
  account,
  progress,
  history,
  streak,
  xp,
  pro,
}: Props) {
  const { state } = account;

  if (state.status === "signedIn") {
    return (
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
    );
  }

  return <SignedOutProfile account={account} />;
}

/** Hors connexion : créer son profil, se connecter ou retrouver l'accès. */
function SignedOutProfile({ account }: { account: Account }) {
  const { state } = account;
  const [mode, setMode] = useState<AuthMode>("signup");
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
        <h1 className="text-3xl font-black text-text">{texts.title}</h1>
        <p className="text-base text-subtle">{texts.intro}</p>
      </div>
      {state.status === "disabled" ? (
        <p className="font-bold text-subtle">Les comptes arrivent bientôt.</p>
      ) : state.status === "loading" ? (
        <p className="font-bold text-subtle">Connexion…</p>
      ) : (
        <div className="flex w-full flex-col gap-5 text-left">
          {state.status === "signedOut" && state.error && (
            <p
              role="alert"
              className="rounded-2xl border-2 border-error/50 bg-error/10 p-3 text-sm font-semibold text-error"
            >
              {state.error}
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
  const stats = Object.values(progress);
  const stars = stats.reduce((sum, s) => sum + s.stars, 0);
  const passed = stats.filter((s) => s.passed).length;
  const best = Math.max(bestWpm(history), ...stats.map((s) => s.bestWpm));
  const [notice, setNotice] = useState<string | null>(null);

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
              Choisis ton nouveau mot de passe
            </h1>
          </div>
          <NewPasswordForm
            id="recovery"
            askCurrent={false}
            onSubmit={account.changePassword}
            onDone={() => {
              setNotice("Mot de passe enregistré.");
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
          {notice}
        </p>
      )}

      <ProfileHeader state={state} pro={pro} />

      <LevelCard xp={xp} />

      <WardrobeLink />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="étoiles"
          value={stars}
          icon={<Star size={28} className="fill-accent text-accent" />}
        />
        <Stat
          label="leçons validées"
          value={passed}
          icon={<GraduationCap size={28} className="text-success" />}
        />
        <Stat
          label={streak > 1 ? "jours de série" : "jour de série"}
          value={streak}
          icon={<Flame size={28} className="fill-streak text-streak" />}
        />
        <Stat
          label="record (mpm)"
          value={best}
          icon={<Gauge size={28} className="text-info" />}
        />
      </section>

      <BadgesPreview />

      <List label="Connexion">
        <PasswordRow onSubmit={account.changePassword} />
        <ListRow
          icon={
            <IconTile color="bg-info">
              <LogOut size={22} />
            </IconTile>
          }
          title="Se déconnecter"
          detail="Tes progrès restent sur cet appareil."
          control={
            <Button variant="secondary" onClick={onSignOut}>
              Déconnexion
            </Button>
          }
        />
        <SignOutEverywhereRow />
      </List>

      <List label="Zone sensible">
        <DeleteAccountRow userId={state.userId} />
      </List>
    </div>
  );
}

/** Photo (modifiable), nom (modifiable), e-mail et état de la synchro. */
function ProfileHeader({ state, pro }: { state: SignedIn; pro: boolean }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(state.name);
  const [busy, setBusy] = useState<"photo" | "name" | null>(null);
  const [error, setError] = useState<string | null>(null);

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
      setError("Choisis une image (JPEG, PNG, WebP…).");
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
      setError("Le nom ne peut pas être vide.");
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
          aria-label="Changer la photo de profil"
          title="Changer la photo"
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
              Nom affiché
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
              aria-label="Enregistrer le nom"
              icon={<Check size={20} aria-hidden="true" />}
            />
            <Button
              variant="ghost"
              aria-label="Annuler"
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
              aria-label="Modifier le nom"
              title="Modifier le nom"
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
            Choisis le nom ou le pseudo qu'on verra sur frappe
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
            Retirer la photo
          </button>
        )}
        {error && (
          <p role="alert" className="text-sm font-semibold text-error">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}

/** Changer de mot de passe (l'actuel est demandé). */
function PasswordRow({ onSubmit }: { onSubmit: Account["changePassword"] }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <ListRow
      icon={
        <IconTile color="bg-accent">
          <KeyRound size={22} />
        </IconTile>
      }
      title="Mot de passe"
      detail={
        done ? (
          <span role="status" className="font-bold text-success">
            Mot de passe modifié.
          </span>
        ) : (
          "Pas encore de mot de passe ? Déconnecte-toi, puis « Mot de passe oublié »."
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
            Modifier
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <ListRow
      icon={
        <IconTile color="bg-purple">
          <MonitorSmartphone size={22} />
        </IconTile>
      }
      title="Déconnecter tous les appareils"
      detail={
        error ??
        "Utile si tu t'es connecté sur un appareil qui n'est pas à toi."
      }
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
          {busy ? "…" : "Partout"}
        </Button>
      }
    />
  );
}

function DeleteAccountRow({ userId }: { userId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <ListRow
      icon={
        <IconTile color="bg-error">
          <Trash2 size={22} />
        </IconTile>
      }
      title="Supprimer mon compte"
      detail="Efface ton profil et tes données en ligne, définitivement."
      control={
        !confirming && (
          <Button
            variant="secondary"
            onClick={() => {
              setConfirming(true);
            }}
          >
            Supprimer
          </Button>
        )
      }
    >
      {confirming && (
        <div className="flex flex-col gap-3 rounded-2xl border-2 border-error/50 bg-error/10 p-4">
          <p className="font-bold text-text">
            Ton compte, ta photo et tes progrès en ligne seront supprimés. Cette
            action est irréversible. Les progrès gardés sur cet appareil y
            restent.
          </p>
          {error && (
            <p role="alert" className="text-sm font-semibold text-error">
              {error}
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
              {busy ? "Suppression…" : "Supprimer définitivement"}
            </Button>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setConfirming(false);
                setError(null);
              }}
            >
              Annuler
            </Button>
          </div>
        </div>
      )}
    </ListRow>
  );
}
