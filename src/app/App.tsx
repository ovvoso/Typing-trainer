import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { BottomNav, Logo, Sidebar } from "./Navigation";
import { UpdateToast } from "../features/pwa/UpdateToast";
import { AccountMenu } from "../features/account/AccountMenu";
import { useAccount } from "../features/account/useAccount";
import {
  hrefFor,
  navigate,
  TRACKS_HOME,
  useAppLocation,
  type NavRoute,
} from "./routes";
import { clearHistory } from "../features/stats/history";
import { useTheme } from "../features/settings/useTheme";
import { useT } from "../shared/i18n";
import { clearHeatmap, heatmapTotals } from "../features/keyboard/heatmap";
import { useSound } from "../features/settings/useSound";
import {
  LayoutContext,
  useKeyboardLayout,
} from "../features/keyboard/LayoutContext";
import { DailyGoalButton } from "../features/goals/DailyGoal";
import {
  dayKey,
  setGoal,
  summarize,
  type GoalMinutes,
} from "../features/goals/daily";
import { QuestList, XpBadge } from "../features/rewards/Quests";
import { questProgress, totalXp } from "../features/rewards/rewards";
import { userData, useUserData } from "../features/sync/userData";
import { useSync } from "../features/sync/useSync";
import { useLeagueXp } from "../features/leagues/useLeagueXp";
import { useClassSync } from "../features/classes/useClassSync";
import {
  hasClassesAccess,
  isClassPlanActive,
  isProActive,
} from "../features/pro/access";
import { usePro } from "../features/pro/usePro";
import { useReminders } from "../features/reminders/useReminders";
import { ProButton } from "../features/pro/ProButton";
import { welcomedPreference } from "../features/onboarding/welcomed";

// Pages chargées à la demande (préchargées ensuite, et mises en cache par le
// service worker pour le hors-ligne) : le premier affichage reste léger.
const loadLessons = () => import("../features/lessons/LessonsPage");
const loadPractice = () => import("../features/practice/PracticePage");
const LessonsPage = lazy(() =>
  loadLessons().then((m) => ({ default: m.LessonsPage })),
);
const PracticePage = lazy(() =>
  loadPractice().then((m) => ({ default: m.PracticePage })),
);
const ReviewPage = lazy(() =>
  import("../features/review/ReviewPage").then((m) => ({
    default: m.ReviewPage,
  })),
);
const CertificatePage = lazy(() =>
  import("../features/certificate/CertificatePage").then((m) => ({
    default: m.CertificatePage,
  })),
);
const StatsPage = lazy(() =>
  import("../features/stats/StatsPage").then((m) => ({
    default: m.StatsPage,
  })),
);
const ProfilePage = lazy(() =>
  import("../features/account/ProfilePage").then((m) => ({
    default: m.ProfilePage,
  })),
);
const BadgesPage = lazy(() =>
  import("../features/rewards/BadgesPage").then((m) => ({
    default: m.BadgesPage,
  })),
);
const WardrobePage = lazy(() =>
  import("../features/mascot/WardrobePage").then((m) => ({
    default: m.WardrobePage,
  })),
);
const LegalPage = lazy(() =>
  import("../features/legal/LegalPage").then((m) => ({
    default: m.LegalPage,
  })),
);
const ProPage = lazy(() =>
  import("../features/pro/ProPage").then((m) => ({ default: m.ProPage })),
);
const CoachPage = lazy(() =>
  import("../features/coach/CoachPage").then((m) => ({
    default: m.CoachPage,
  })),
);
const CoachSession = lazy(() =>
  import("../features/coach/CoachSession").then((m) => ({
    default: m.CoachSession,
  })),
);
const LeaguesPage = lazy(() =>
  import("../features/leagues/LeaguesPage").then((m) => ({
    default: m.LeaguesPage,
  })),
);
const ClassesPage = lazy(() =>
  import("../features/classes/ClassesPage").then((m) => ({
    default: m.ClassesPage,
  })),
);
const RightRail = lazy(() =>
  import("./RightRail").then((m) => ({ default: m.RightRail })),
);
const NotFoundPage = lazy(() =>
  import("../features/errors/NotFoundPage").then((m) => ({
    default: m.NotFoundPage,
  })),
);
const Welcome = lazy(() =>
  import("../features/onboarding/Welcome").then((m) => ({
    default: m.Welcome,
  })),
);
const SettingsPage = lazy(() =>
  import("../features/settings/SettingsPage").then((m) => ({
    default: m.SettingsPage,
  })),
);

/** Précharge les pages de frappe quand le navigateur n'a rien d'autre à faire. */
function usePrefetchPages() {
  useEffect(() => {
    const prefetch = () => {
      void loadLessons();
      void loadPractice();
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(prefetch, { timeout: 3000 });
      return () => {
        window.cancelIdleCallback(id);
      };
    }
    const timer = setTimeout(prefetch, 1500);
    return () => {
      clearTimeout(timer);
    };
  }, []);
}

export default function App() {
  const t = useT();
  const { route, lessonId, notFound, sub } = useAppLocation();

  // Données de progression (locales, synchronisées si un compte est connecté).
  const {
    history: historyState,
    lessons: progress,
    daily,
    heatmap: heatmapState,
    rewards,
  } = useUserData();
  const history = historyState.runs;
  // Carte cumulée de tous les appareils (recalculée seulement si elle change).
  const heatmap = useMemo(() => heatmapTotals(heatmapState), [heatmapState]);
  // Instant de référence pour « aujourd'hui » : mis à jour à chaque fin de
  // partie et quand l'onglet redevient visible (passage de minuit).
  const [dailyNow, setDailyNow] = useState(() => Date.now());
  const dailySummary = useMemo(
    () => summarize(daily, dailyNow),
    [daily, dailyNow],
  );
  const quests = useMemo(
    () => questProgress(rewards, dayKey(dailyNow)),
    [rewards, dailyNow],
  );
  const xp = useMemo(() => totalXp(rewards), [rewards]);
  const { theme, selectTheme } = useTheme();
  const { layout, selectLayout } = useKeyboardLayout();
  const sound = useSound();
  const account = useAccount();
  useSync(account.state.status === "signedIn" ? account.state.userId : null);
  useLeagueXp(account.state, rewards, dailyNow);
  useClassSync(account.state, {
    history: historyState,
    lessons: progress,
    daily,
    rewards,
    heatmap: heatmapState,
  });
  const pro = usePro(
    account.state.status === "signedIn" ? account.state.userId : null,
  );
  const isPro =
    pro.view.status === "ready" && isProActive(pro.view.value, dailyNow);
  // Offre Classe : le menu Classes n'apparaît qu'aux formateurs abonnés et
  // aux élèves (une invitation #/classes/rejoindre/… marche pour tous).
  const classPlan =
    pro.view.status === "ready"
      ? isClassPlanActive(pro.view.value, dailyNow)
      : null;
  const hasClasses =
    pro.view.status === "ready" && hasClassesAccess(pro.view.value, dailyNow);
  const hiddenRoutes = useMemo<readonly NavRoute[]>(
    () => (hasClasses ? [] : ["classes"]),
    [hasClasses],
  );
  // Gel de série (frappe Pro) : posé au retour sur les jours manqués.
  useEffect(() => {
    if (!isPro) return;
    void import("../features/goals/freeze").then(({ protectStreak }) => {
      const next = protectStreak(userData.get().daily, Date.now());
      if (next) userData.set({ daily: next });
    });
  }, [isPro, daily, dailyNow]);
  // Abonnement terminé : Clac rend ses accessoires Pro ou Classe.
  const proKnown =
    pro.view.status === "ready" || account.state.status === "signedOut";
  useEffect(() => {
    if (!proKnown || (isPro && hasClasses)) return;
    void import("../features/mascot/outfit").then(
      ({ outfitStore, withoutLapsed }) => {
        const outfit = outfitStore.get();
        const kept = withoutLapsed(outfit, { pro: isPro, classes: hasClasses });
        if (
          kept.head !== outfit.head ||
          kept.eyes !== outfit.eyes ||
          kept.neck !== outfit.neck
        ) {
          outfitStore.set(kept);
        }
      },
    );
  }, [proKnown, isPro, hasClasses]);
  useReminders(daily);
  usePrefetchPages();
  const signOut = useCallback(() => {
    void account.signOut();
  }, [account]);

  // Première visite : écran d'accueil, sauf si l'appareil a déjà des
  // progrès ou une session (anciens utilisateurs, retour d'un lien).
  const [welcomed, setWelcomed] = useState(
    () => welcomedPreference.load() === "true",
  );
  const isNewDevice =
    history.length === 0 && Object.keys(progress).length === 0;
  const showWelcome =
    !welcomed &&
    isNewDevice &&
    // Retour d'un lien qui a échoué : l'explication s'affiche sur le profil.
    ((account.state.status === "signedOut" && !account.state.error) ||
      account.state.status === "disabled");
  useEffect(() => {
    // Connecté ou déjà actif : l'accueil ne reviendra plus sur cet appareil.
    if (!welcomed && !showWelcome && account.state.status !== "loading") {
      welcomedPreference.save("true");
    }
  }, [welcomed, showWelcome, account.state.status]);

  // Écran de frappe (ou de leçon, ou page introuvable) : toute la place,
  // sans colonne de droite.
  const focused =
    notFound ||
    route === "practice" ||
    route === "review" ||
    route === "certificate" ||
    route === "coachSession" ||
    // Leçon ou défi (vérifiés par la page des leçons, qui revient à la
    // carte ou affiche « introuvable » si besoin).
    (route === "lessons" && lessonId !== null);

  const resetHeatmap = useCallback(() => {
    userData.set({ heatmap: clearHeatmap(Date.now()) });
  }, []);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") setDailyNow(Date.now());
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const changeGoal = (minutes: GoalMinutes) => {
    const now = Date.now();
    userData.set({ daily: setGoal(userData.get().daily, minutes, now) });
    setDailyNow(now);
  };

  const goalProps = {
    summary: dailySummary,
    goalMinutes: daily.goalMinutes,
    onSetGoal: changeGoal,
  };

  if (showWelcome) {
    return (
      <Suspense fallback={null}>
        <Welcome
          account={account}
          onStart={() => {
            welcomedPreference.save("true");
            setWelcomed(true);
            navigate(hrefFor("lessons"), true);
          }}
        />
      </Suspense>
    );
  }

  return (
    <LayoutContext.Provider value={layout}>
      <div className="flex min-h-full">
        <Sidebar
          route={route}
          hidden={hiddenRoutes}
          footer={
            <>
              {/* Grand écran : la barre du haut est masquée, Pro reste en vue. */}
              <span className="hidden px-2 xl:block">
                <ProButton pro={isPro} />
              </span>
              <AccountMenu
                state={account.state}
                onSignOut={signOut}
                pro={isPro}
                expanded
                placement="up"
              />
            </>
          }
        />

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Barre du haut : série, objectif et compte (petits écrans, et
            pendant la frappe). */}
          <header
            className={`sticky top-0 z-20 flex items-center justify-between gap-3 border-b-2 border-border bg-bg/95 px-4 py-2 backdrop-blur sm:px-6 ${focused ? "" : "xl:hidden"}`}
          >
            <span className="md:invisible">
              <Logo compact />
            </span>
            <div className="flex items-center gap-1">
              {!focused && <ProButton pro={isPro} />}
              <DailyGoalButton {...goalProps} badge={<XpBadge xp={xp} />}>
                <div className="mt-5 flex flex-col gap-4 border-t-2 border-border pt-5">
                  <h2 className="text-lg font-extrabold text-text">
                    {t({ fr: "Quêtes du jour", en: "Daily quests" })}
                  </h2>
                  <QuestList quests={quests} />
                </div>
              </DailyGoalButton>
              <span className="md:hidden">
                <AccountMenu
                  state={account.state}
                  onSignOut={signOut}
                  pro={isPro}
                />
              </span>
            </div>
          </header>

          <div className="mx-auto flex w-full max-w-6xl flex-1 gap-10 px-4 py-6 sm:px-8 lg:py-10">
            <main
              className={`flex min-w-0 flex-1 flex-col gap-8 ${focused ? "justify-center" : ""}`}
            >
              <Suspense fallback={null}>
                {notFound && <NotFoundPage />}

                {!notFound && (route === "lessons" || route === "tracks") && (
                  <LessonsPage
                    progress={progress}
                    lessonId={route === "tracks" ? TRACKS_HOME : lessonId}
                    heatmap={heatmap}
                    pro={isPro}
                    accountName={
                      account.state.status === "signedIn"
                        ? account.state.name
                        : null
                    }
                    onType={sound.play}
                    onPlayed={setDailyNow}
                  />
                )}

                {route === "practice" && (
                  <PracticePage
                    history={history}
                    heatmap={heatmap}
                    onType={sound.play}
                    onPlayed={setDailyNow}
                  />
                )}

                {route === "review" && (
                  <ReviewPage
                    heatmap={heatmap}
                    pro={isPro}
                    onType={sound.play}
                    onPlayed={setDailyNow}
                  />
                )}

                {route === "certificate" && (
                  <CertificatePage
                    heatmap={heatmap}
                    account={account.state}
                    pro={pro}
                    onType={sound.play}
                    onPlayed={setDailyNow}
                  />
                )}

                {route === "stats" && (
                  <StatsPage
                    history={history}
                    progress={progress}
                    streak={dailySummary.streak}
                    heatmap={heatmap}
                    pro={isPro}
                  />
                )}

                {route === "coach" && <CoachPage pro={isPro} />}

                {route === "coachSession" && (
                  <CoachSession
                    pro={isPro}
                    heatmap={heatmap}
                    onType={sound.play}
                    onPlayed={setDailyNow}
                  />
                )}

                {route === "badges" && <BadgesPage />}

                {route === "wardrobe" && (
                  <WardrobePage xp={xp} pro={isPro} classes={hasClasses} />
                )}

                {route === "leagues" && (
                  <LeaguesPage
                    account={account.state}
                    rewards={rewards}
                    now={dailyNow}
                  />
                )}

                {route === "classes" && (
                  <ClassesPage
                    account={account.state}
                    sub={sub}
                    classPlan={classPlan}
                    onAccessChange={pro.refresh}
                  />
                )}

                {route === "pro" && (
                  <ProPage account={account.state} pro={pro} />
                )}

                {(route === "terms" ||
                  route === "sales" ||
                  route === "privacy") && <LegalPage id={route} />}

                {(route === "profile" || route === "signIn") && (
                  <ProfilePage
                    key={route}
                    signIn={route === "signIn"}
                    account={account}
                    pro={isPro}
                    progress={progress}
                    history={history}
                    streak={dailySummary.streak}
                    xp={xp}
                  />
                )}

                {route === "settings" && (
                  <SettingsPage
                    account={account.state}
                    theme={theme}
                    onSelectTheme={selectTheme}
                    layout={layout}
                    onSelectLayout={selectLayout}
                    sound={sound.enabled}
                    onToggleSound={sound.toggle}
                    goalMinutes={daily.goalMinutes}
                    onSetGoal={changeGoal}
                    hasHistory={history.length > 0}
                    onResetHistory={() => {
                      userData.set({ history: clearHistory(Date.now()) });
                    }}
                    hasHeatmap={Object.keys(heatmap).length > 0}
                    onResetHeatmap={resetHeatmap}
                  />
                )}
              </Suspense>
            </main>

            {!focused && (
              <aside className="sticky top-10 hidden w-80 shrink-0 flex-col gap-6 self-start xl:flex">
                <Suspense fallback={null}>
                  <RightRail
                    goal={goalProps}
                    quests={quests}
                    xp={xp}
                    account={account.state}
                    pro={isPro}
                  />
                </Suspense>
              </aside>
            )}
          </div>

          <BottomNav route={route} hidden={hiddenRoutes} />
        </div>

        <UpdateToast />
      </div>
    </LayoutContext.Provider>
  );
}
