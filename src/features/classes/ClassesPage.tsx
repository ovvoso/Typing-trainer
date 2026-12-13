import { useEffect, useId, useState, type FormEvent } from "react";
import {
  ChevronRight,
  Crown,
  DoorOpen,
  GraduationCap,
  LogIn,
  Plus,
  School,
  Users,
} from "lucide-react";
import { classHref, hrefFor, navigate } from "../../app/routes";
import { useT, type Text } from "../../shared/i18n";
import { Button } from "../../shared/ui/Button";
import { Card } from "../../shared/ui/Card";
import { PageHeader } from "../../shared/ui/PageHeader";
import { INPUT, LABEL } from "../account/fields";
import { loadClient } from "../account/client";
import type { AccountState } from "../account/useAccount";
import { MascotSays } from "../mascot/Mascot";
import { userData } from "../sync/userData";
import {
  ClassError,
  ClassesUnavailableError,
  createClass,
  explainClassError,
  fetchClasses,
  joinClass,
  leaveClass,
  syncStats,
} from "./api";
import {
  formatCode,
  isClassCode,
  JOIN_SEGMENT,
  normalizeCode,
  studentStats,
  type SchoolClass,
} from "./classes";
import { ClassRoster } from "./ClassRoster";
import { StudentPage } from "./StudentPage";
import { clearHomework, useHomework } from "./homework";
import { refreshHomework } from "./homeworkSync";
import { HomeworkRow } from "./HomeworkItem";
import { classMemberPreference, pendingJoinPreference } from "./useClassSync";

type SignedIn = Extract<AccountState, { status: "signedIn" }>;

type View =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "error" }
  | { status: "ready"; teaching: SchoolClass[]; joined: SchoolClass[] };

/**
 * Plan Classe : les classes du formateur, celles que suit l'élève, et la
 * page d'une classe (`#/classes/<id>`). `#/classes/rejoindre/<code>` ouvre
 * la page avec le code déjà saisi.
 */
/** Chiffres actuels de l'élève, envoyés dès qu'il rejoint une classe. */
function currentStats() {
  return studentStats(userData.get(), Date.now());
}

/**
 * Offre Classe du compte : `true` active, `false` absente ou finie, `null`
 * pas encore connue.
 */
export type ClassPlan = boolean | null;

export function ClassesPage({
  account,
  sub,
  classPlan = null,
  onAccessChange,
}: {
  account: AccountState;
  sub?: string;
  classPlan?: ClassPlan;
  /** Après avoir rejoint ou créé une classe : relire les droits (Pro). */
  onAccessChange?: () => void;
}) {
  const joinCode = sub?.startsWith(`${JOIN_SEGMENT}/`)
    ? normalizeCode(sub.slice(JOIN_SEGMENT.length + 1))
    : "";

  if (account.status !== "signedIn") {
    return (
      <SignedOut joinCode={joinCode} disabled={account.status === "disabled"} />
    );
  }

  if (sub && joinCode === "" && !sub.startsWith(JOIN_SEGMENT)) {
    const [classId = "", userId] = sub.split("/");
    return userId ? (
      <StudentPage key={sub} classId={classId} userId={userId} />
    ) : (
      <ClassRoster key={sub} classId={classId} />
    );
  }
  return (
    <ClassList
      account={account}
      initialCode={joinCode || pendingJoinPreference.load()}
      classPlan={classPlan}
      onAccessChange={onAccessChange}
    />
  );
}

function SignedOut({
  joinCode,
  disabled,
}: {
  joinCode: string;
  disabled: boolean;
}) {
  const t = useT();
  // Invitation ouverte sans compte : le code attend la connexion.
  useEffect(() => {
    if (isClassCode(joinCode)) pendingJoinPreference.save(joinCode);
  }, [joinCode]);
  return (
    <section className="flex flex-col items-center gap-6 py-6 text-center">
      <PageHeader title={t({ fr: "Classes", en: "Classes" })} />
      <MascotSays mood="wave">
        {disabled
          ? t({
              fr: "Les classes demandent un compte, pas encore disponible dans cette version.",
              en: "Classes need an account, not available in this version yet.",
            })
          : t({
              fr: "Connecte-toi pour créer ta classe ou rejoindre celle de ton formateur.",
              en: "Sign in to create your class or join your teacher's class.",
            })}
      </MascotSays>
      {!disabled && (
        <a
          href={hrefFor("signIn")}
          className="press flex min-h-13 w-full max-w-sm items-center justify-center gap-2 rounded-2xl bg-accent px-6 text-base font-extrabold tracking-wide text-on-accent uppercase [--press:color-mix(in_oklab,var(--color-accent),black_30%)]"
        >
          <LogIn size={20} aria-hidden="true" />
          {t({ fr: "Se connecter", en: "Sign in" })}
        </a>
      )}
      {joinCode !== "" && (
        <p className="text-sm text-subtle">
          {t({
            fr: `Code de la classe : ${formatCode(joinCode)}. Après la connexion, reviens dans Classes : il sera déjà rempli.`,
            en: `Class code: ${formatCode(joinCode)}. After signing in, come back to Classes: it will be filled in for you.`,
          })}
        </p>
      )}
    </section>
  );
}

function ClassList({
  account,
  initialCode,
  classPlan,
  onAccessChange,
}: {
  account: SignedIn;
  initialCode: string;
  classPlan: ClassPlan;
  onAccessChange: (() => void) | undefined;
}) {
  const t = useT();
  const [view, setView] = useState<View>({ status: "loading" });
  const [version, setVersion] = useState(0);
  const refresh = () => {
    setVersion((v) => v + 1);
    onAccessChange?.();
  };

  useEffect(() => {
    let alive = true;
    const isAlive = () => alive;
    void (async () => {
      let next: View;
      try {
        const client = await loadClient();
        const found = await fetchClasses(client, account.userId);
        classMemberPreference.save(found.joined.length > 0 ? "true" : "false");
        if (found.joined.length === 0) clearHomework();
        else {
          // Devoirs relus en arrière-plan (serveur sans devoirs : ignoré).
          void refreshHomework(client, account.userId, userData.get()).catch(
            () => undefined,
          );
        }
        next = { status: "ready", ...found };
      } catch (error) {
        next =
          error instanceof ClassesUnavailableError
            ? { status: "unavailable" }
            : { status: "error" };
      }
      if (isAlive()) setView(next);
    })();
    return () => {
      alive = false;
    };
  }, [account.userId, version]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={t({ fr: "Classes", en: "Classes" })}
        description={t({
          fr: "Suis les progrès de tes élèves, ou rejoins la classe de ton formateur.",
          en: "Follow your students' progress, or join your teacher's class.",
        })}
      />

      {view.status === "unavailable" && (
        <MascotSays mood="think">
          {t({
            fr: "Le Plan Classe n'est pas encore activé sur le serveur.",
            en: "Classes are not enabled on the server yet.",
          })}
        </MascotSays>
      )}
      {view.status === "error" && (
        <p role="alert" className="text-base font-semibold text-error">
          {t({
            fr: "Impossible de lire tes classes. Vérifie ta connexion.",
            en: "Could not load your classes. Check your connection.",
          })}
        </p>
      )}

      <JoinCard
        account={account}
        initialCode={initialCode}
        onJoined={refresh}
      />

      {view.status === "ready" && view.joined.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-black text-text">
            {t({ fr: "Mes classes", en: "My classes" })}
          </h2>
          <ul className="flex flex-col gap-3">
            {view.joined.map((c) => (
              <JoinedClass key={c.id} schoolClass={c} onLeft={refresh} />
            ))}
          </ul>
        </section>
      )}

      <TeacherSection
        account={account}
        classes={view.status === "ready" ? view.teaching : null}
        classPlan={classPlan}
        onCreated={onAccessChange}
      />
    </div>
  );
}

/** Rejoindre une classe avec le code (ou le lien) donné par le formateur. */
function JoinCard({
  account,
  initialCode,
  onJoined,
}: {
  account: SignedIn;
  initialCode: string;
  onJoined: () => void;
}) {
  const t = useT();
  const id = useId();
  const [code, setCode] = useState(() => formatCode(initialCode));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Text | null>(null);
  const [joined, setJoined] = useState<SchoolClass | null>(null);
  const normalized = normalizeCode(code);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!isClassCode(normalized) || busy) return;
    setBusy(true);
    setError(null);
    try {
      const client = await loadClient();
      const profile = { name: account.name, avatarUrl: account.avatarUrl };
      const schoolClass = await joinClass(client, normalized, profile);
      classMemberPreference.save("true");
      pendingJoinPreference.save("");
      // Premiers chiffres tout de suite : le formateur voit l'élève à jour.
      await syncStats(client, profile, currentStats());
      setJoined(schoolClass);
      setCode("");
      if (initialCode !== "") navigate(hrefFor("classes"), true);
      onJoined();
    } catch (e) {
      // Code refusé par le serveur : l'invitation en attente ne sert plus.
      if (e instanceof ClassError) pendingJoinPreference.save("");
      setError(explainClassError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title={t({ fr: "Rejoindre une classe", en: "Join a class" })}
      icon={<GraduationCap size={22} aria-hidden="true" />}
      description={t({
        fr: "Entre le code donné par ton formateur, ton école ou ton cybercafé.",
        en: "Enter the code given by your teacher, school or training center.",
      })}
      className={initialCode !== "" ? "border-accent" : ""}
    >
      <form
        onSubmit={(e) => void submit(e)}
        className="flex flex-col gap-3"
        aria-describedby={`${id}-consent`}
      >
        <label htmlFor={`${id}-code`} className={LABEL}>
          {t({ fr: "Code de la classe", en: "Class code" })}
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id={`${id}-code`}
            value={code}
            maxLength={12}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="ABCD-EFGH"
            aria-invalid={error !== null}
            onChange={(e) => {
              setCode(e.target.value);
              setError(null);
            }}
            className={`${INPUT} font-mono tracking-widest uppercase`}
          />
          <Button
            type="submit"
            size="lg"
            disabled={!isClassCode(normalized) || busy}
            icon={<DoorOpen size={20} aria-hidden="true" />}
            className="shrink-0"
          >
            {busy
              ? t({ fr: "Un instant…", en: "One moment…" })
              : t({ fr: "Rejoindre", en: "Join" })}
          </Button>
        </div>
        <p id={`${id}-consent`} className="text-sm text-subtle">
          {t({
            fr: "Ton formateur verra ton nom, ta photo et tes chiffres de frappe : vitesse, précision, leçons validées et temps d'entraînement. Tu peux quitter la classe à tout moment.",
            en: "Your teacher will see your name, photo and typing figures: speed, accuracy, lessons passed and practice time. You can leave the class at any time.",
          })}
        </p>
        {error && (
          <p role="alert" className="text-sm font-semibold text-error">
            {t(error)}
          </p>
        )}
        {joined && (
          <p role="status" className="text-sm font-bold text-success">
            {t({
              fr: `Bienvenue dans « ${joined.name} » ! Tes progrès arrivent chez ${joined.ownerName}.`,
              en: `Welcome to “${joined.name}”! Your progress now reaches ${joined.ownerName}.`,
            })}
          </p>
        )}
      </form>
    </Card>
  );
}

/** Une classe suivie par l'élève, qu'il peut quitter. */
function JoinedClass({
  schoolClass,
  onLeft,
}: {
  schoolClass: SchoolClass;
  onLeft: () => void;
}) {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Text | null>(null);
  const [now] = useState(Date.now);
  const homework = useHomework().filter((h) => h.classId === schoolClass.id);

  const leave = async () => {
    setBusy(true);
    setError(null);
    try {
      await leaveClass(await loadClient(), schoolClass.id);
      onLeft();
    } catch (e) {
      setError(explainClassError(e));
      setBusy(false);
    }
  };

  return (
    <li className="flex flex-col gap-3 rounded-3xl border-2 border-border bg-surface p-4">
      <div className="flex items-center gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-info/15 text-info-ink">
          <School size={26} aria-hidden="true" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-lg font-black text-text">
            {schoolClass.name}
          </span>
          <span className="truncate text-sm font-semibold text-subtle">
            {t({
              fr: `Formateur : ${schoolClass.ownerName}`,
              en: `Teacher: ${schoolClass.ownerName}`,
            })}
          </span>
        </span>
        {!confirming && (
          <Button
            variant="ghost"
            onClick={() => {
              setConfirming(true);
            }}
          >
            {t({ fr: "Quitter", en: "Leave" })}
          </Button>
        )}
      </div>
      {homework.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-extrabold tracking-wide text-subtle uppercase">
            {t({ fr: "Devoirs", en: "Homework" })}
          </h3>
          <ul className="flex flex-col gap-2">
            {homework.map((item) => (
              <HomeworkRow
                key={item.id}
                assignment={item}
                done={item.done}
                now={now}
              />
            ))}
          </ul>
        </div>
      )}
      {confirming && (
        <div className="flex flex-col gap-3 rounded-2xl border-2 border-error/40 bg-error/10 p-3">
          <p className="text-sm font-bold text-text">
            {t({
              fr: "Ton formateur ne verra plus tes progrès. Tu pourras revenir avec le code.",
              en: "Your teacher will no longer see your progress. You can come back with the code.",
            })}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => void leave()}
            >
              {t({ fr: "Quitter la classe", en: "Leave the class" })}
            </Button>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setConfirming(false);
              }}
            >
              {t({ fr: "Annuler", en: "Cancel" })}
            </Button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm font-semibold text-error">
          {t(error)}
        </p>
      )}
    </li>
  );
}

/** Classes animées par le compte, et création d'une nouvelle classe. */
function TeacherSection({
  account,
  classes,
  classPlan,
  onCreated,
}: {
  account: SignedIn;
  /** `null` : liste pas encore lue. */
  classes: SchoolClass[] | null;
  classPlan: ClassPlan;
  onCreated: (() => void) | undefined;
}) {
  const t = useT();
  const id = useId();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Text | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const clean = name.trim();
    if (clean === "" || busy) return;
    setBusy(true);
    setError(null);
    try {
      const created = await createClass(
        await loadClient(),
        clean,
        account.name,
      );
      onCreated?.();
      navigate(classHref(created.id));
    } catch (e) {
      setError(explainClassError(e));
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-black text-text">
          {t({ fr: "Je suis formateur", en: "I am a teacher" })}
        </h2>
        <p className="text-sm text-subtle">
          {t({
            fr: "Crée une classe, partage son code, et suis la vitesse, la précision et l'assiduité de chaque élève.",
            en: "Create a class, share its code, and follow each student's speed, accuracy and regularity.",
          })}
        </p>
      </div>

      {classPlan === false && (
        <ClassPlanPromo ended={classes !== null && classes.length > 0} />
      )}

      {classes && classes.length > 0 && (
        <ul className="flex flex-col gap-3">
          {classes.map((c) => (
            <li key={c.id}>
              <a
                href={classHref(c.id)}
                className="press flex items-center gap-4 rounded-3xl border-2 border-b-4 border-border bg-surface p-4 [--press:var(--color-border)]"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent/20 text-accent-ink">
                  <Users size={26} aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-lg font-black text-text">
                    {c.name}
                  </span>
                  <span className="font-mono text-sm font-bold tracking-widest text-subtle">
                    {formatCode(c.code)}
                  </span>
                </span>
                <ChevronRight
                  size={24}
                  aria-hidden="true"
                  className="text-subtle"
                />
              </a>
            </li>
          ))}
        </ul>
      )}

      {classPlan === true && (
        <form
          onSubmit={(e) => void submit(e)}
          className="flex flex-col gap-2 rounded-3xl border-2 border-dashed border-border p-4"
        >
          <label htmlFor={`${id}-name`} className={LABEL}>
            {t({ fr: "Nouvelle classe", en: "New class" })}
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id={`${id}-name`}
              value={name}
              maxLength={60}
              autoComplete="off"
              placeholder={t({
                fr: "Ex. Bureautique, groupe du soir",
                en: "E.g. Office skills, evening group",
              })}
              onChange={(e) => {
                setName(e.target.value);
              }}
              className={INPUT}
            />
            <Button
              type="submit"
              size="lg"
              variant="secondary"
              disabled={name.trim() === "" || busy}
              icon={<Plus size={20} aria-hidden="true" />}
              className="shrink-0"
            >
              {t({ fr: "Créer", en: "Create" })}
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-sm font-semibold text-error">
              {t(error)}
            </p>
          )}
        </form>
      )}
    </section>
  );
}

/** Offre Classe absente ou finie : ce qu'elle donne et où la prendre. */
function ClassPlanPromo({ ended }: { ended: boolean }) {
  const t = useT();
  return (
    <div className="flex flex-col gap-3 rounded-3xl border-2 border-accent/60 bg-accent/10 p-5">
      <p className="flex items-center gap-2 text-lg font-black text-text">
        <Crown size={22} aria-hidden="true" className="text-accent-ink" />
        {ended
          ? t({
              fr: "Ton offre Classe est terminée",
              en: "Your Class plan has ended",
            })
          : t({ fr: "Offre Classe", en: "Class plan" })}
      </p>
      <p className="text-base text-text">
        {ended
          ? t({
              fr: "Tes classes restent consultables. Renouvelle l'offre pour inviter des élèves, donner des devoirs et leur rendre frappe Pro.",
              en: "Your classes stay readable. Renew the plan to invite students, give homework and give them frappe Pro again.",
            })
          : t({
              fr: "3 classes de 10 élèves, frappe Pro inclus pour toi et tes élèves, le suivi de chacun et des devoirs.",
              en: "3 classes of 10 students, frappe Pro included for you and your students, progress tracking and homework.",
            })}
      </p>
      <a
        href={hrefFor("pro")}
        className="press flex min-h-12 items-center justify-center rounded-2xl bg-accent px-6 text-base font-extrabold tracking-wide text-on-accent uppercase [--press:color-mix(in_oklab,var(--color-accent),black_30%)] sm:self-start"
      >
        {t({ fr: "Voir l'offre Classe", en: "See the Class plan" })}
      </a>
    </div>
  );
}
