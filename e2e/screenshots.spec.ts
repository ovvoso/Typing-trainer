import type { Page } from "@playwright/test";
import {
  expect,
  open,
  pressChar,
  signIn,
  SUPABASE,
  test,
  USER,
} from "./fixtures";

/**
 * Captures d'écran de la page de présentation (/decouvrir/). Ce n'est pas un
 * test : il ne tourne qu'avec `SHOTS=1`, puis `scripts/landing-shots.sh`
 * convertit les images en WebP dans `public/decouvrir/`.
 *
 *   SHOTS=1 npx playwright test screenshots
 */
test.skip(!process.env.SHOTS, "Captures à la demande (SHOTS=1)");

// Sans service worker : pas de bandeau « Prête à fonctionner hors ligne ».
test.use({
  serviceWorkers: "block",
  deviceScaleFactor: 2,
});

const OUT = "test-results/landing-shots";

/** Les chapitres « Rangée de repos » et « Rangée du haut » sont faits. */
const DONE = [
  "hands",
  "l1",
  "home-gh",
  "home-gh-mix",
  "l2",
  "l2-mix",
  "home-sl",
  "home-sl-mix",
  "l3",
  "l3-mix",
  "home-review",
  "home-rhythm",
  "home-test",
  "top-e",
  "top-e-mix",
  "top-i",
  "top-i-mix",
  "top-ru",
  "top-ru-mix",
  "top-ty",
  "top-ty-mix",
  "top-first-words",
  "top-zo",
  "top-zo-mix",
  "l4",
  "l4-mix",
  "l5",
  "top-test",
];

/** Un mois de pratique régulière : la vitesse monte de 16 à 41 mots/min. */
async function seedProgress(page: Page): Promise<void> {
  await page.addInitScript((done) => {
    const DAY = 86_400_000;
    const now = Date.now();
    const key = (time: number) => {
      const d = new Date(time);
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${String(d.getFullYear())}-${month}-${day}`;
    };
    const save = (name: string, version: number, data: unknown) => {
      localStorage.setItem(`frappe.${name}`, JSON.stringify({ version, data }));
    };
    const lessons: Record<string, unknown> = {};
    done.forEach((id, i) => {
      lessons[id] = {
        passed: true,
        bestWpm: 14 + i,
        bestAcc: 93 + (i % 6),
        stars: i % 5 === 3 ? 2 : 3,
      };
    });
    save("lessons", 2, lessons);

    const played = [...Array(30).keys()].filter(
      (ago) => ago < 14 || ago % 6 !== 2,
    );
    const runs = played
      .slice()
      .reverse()
      .map((ago, i) => {
        const wpm = Math.round(16 + i * 1.0 + ((i * 7) % 5) - 2);
        const accuracy = 90 + ((i * 3) % 8);
        return {
          id: `shot-${String(i)}`,
          date: now - ago * DAY - 3_600_000,
          mode: "time",
          amount: 60,
          wpm,
          raw: wpm + 3,
          accuracy,
          chars: wpm * 5,
          errors: Math.round((wpm * 5 * (100 - accuracy)) / 100),
        };
      });
    save("history", 2, { runs, clearedAt: 0 });

    const days: Record<string, unknown> = {};
    const rewards: Record<string, unknown> = {};
    for (const ago of played) {
      const minutes = 10 + ((ago * 5) % 12);
      days[key(now - ago * DAY)] = {
        ms: { shot: minutes * 60_000 },
        met: minutes >= 10,
      };
      rewards[key(now - ago * DAY)] = {
        shot: {
          xp: minutes * 9,
          plays: 3,
          lessons: 1,
          perfect: 1,
          accurate: 2,
          ms: minutes * 60_000,
        },
      };
    }
    save("daily", 2, { goalMinutes: 10, goalUpdatedAt: 0, days });
    save("rewards", 1, { days: rewards });

    const keys = Object.fromEntries(
      "azertyuiopqsdfghjklmwxcvbn".split("").map((k, i) => [
        k,
        {
          attempts: 400 + i * 13,
          errors: "qmwù".includes(k) ? 38 : 6 + (i % 5) * 2,
        },
      ]),
    );
    const sessions = runs.slice(-12).map((run, i) => ({
      at: run.date,
      kind: "lesson",
      wpm: run.wpm,
      acc: run.accuracy,
      ms: 60_000,
      chars: run.chars,
      errors: run.errors,
      backspaces: 8,
      pauses: 1,
      first: run.wpm + 2,
      last: run.wpm - 2 + (i % 3),
      steady: 72 + i,
    }));
    save("coach", 1, {
      devices: {
        shot: {
          since: 0,
          updatedAt: now,
          confusions: { qa: 11, mù: 7, éè: 5 },
          timing: { q: { n: 60, ms: 21000 }, m: { n: 50, ms: 15000 } },
          classes: {
            lower: { attempts: 4000, errors: 180, n: 3800, ms: 900000 },
          },
          sessions,
        },
      },
      clearedAt: 0,
    });
    save("heatmap", 2, {
      devices: { shot: { since: 0, updatedAt: now, keys } },
      clearedAt: 0,
    });
  }, DONE);
}

/** Largeur du menu latéral sur ordinateur. */
const SIDEBAR = 256;

/**
 * Capture la page. `content` retire le menu latéral sur ordinateur : la page
 * de présentation montre alors le contenu en plus grand.
 */
async function shot(
  page: Page,
  name: string,
  { content = false }: { content?: boolean } = {},
): Promise<void> {
  await page.mouse.move(0, 0);
  const viewport = page.viewportSize();
  const clip =
    content && viewport && test.info().project.name === "ordinateur"
      ? {
          x: SIDEBAR,
          y: 0,
          width: viewport.width - SIDEBAR,
          height: viewport.height,
        }
      : undefined;
  // Laisse finir les animations d'arrivée.
  await page.waitForTimeout(900);
  await page.screenshot({
    path: `${OUT}/${name}-${test.info().project.name}.png`,
    clip,
  });
}

test("carte des leçons", async ({ page }) => {
  await seedProgress(page);
  await open(page, "#/lecons");
  await expect(
    page.getByText("COMMENCER", { exact: false }).first(),
  ).toBeVisible();
  await page.waitForTimeout(600);
  await page.mouse.wheel(0, -260);
  await shot(page, "map");
});

test("leçon avec les mains et Clac", async ({ page }) => {
  await seedProgress(page);
  await open(page, "#/lecons/bottom-cv");
  await page.getByRole("button", { name: "C'est parti" }).click();
  const text = (await page.getByTestId("typing-text").textContent()) ?? "";
  // Au rythme d'une personne (environ 40 mots par minute).
  for (const char of text.slice(0, 14)) {
    await pressChar(page, char);
    await page.waitForTimeout(280);
  }
  await shot(page, "lesson", { content: true });
});

test.describe("première visite", () => {
  test.use({ welcomed: false, handsDone: false });

  test("des mains à ton image", async ({ page }) => {
    await open(page, "#/lecons");
    await page.getByRole("button", { name: "Commencer", exact: true }).click();
    await expect(
      page.getByRole("img", { name: "Aperçu des mains posées sur le clavier" }),
    ).toBeVisible();
    await shot(page, "hands");
  });
});

test("statistiques", async ({ page }) => {
  await seedProgress(page);
  await open(page, "#/statistiques");
  await expect(page.getByRole("heading", { name: "Ta série" })).toBeVisible();
  await shot(page, "stats", { content: true });
});

test("coach", async ({ page }) => {
  await seedProgress(page);
  await open(page, "#/coach");
  await shot(page, "coach", { content: true });
});

test("badges", async ({ page }) => {
  await seedProgress(page);
  await open(page, "#/badges");
  await shot(page, "badges", { content: true });
});

const CLASS = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Bureautique — 2ᵉ année",
  owner_name: "Awa",
  code: "KDM4P7QX",
  owner_id: USER.id,
  created_at: "2026-11-20T10:00:00Z",
};

const STUDENTS = [
  ["Moussa Diallo", 41, 36, 95, 24, 6, ["q", "m", "é"]],
  ["Fatou Ndiaye", 47, 44, 97, 31, 12, ["w", "ç"]],
  ["Ibrahima Sow", 29, 26, 91, 15, 3, ["a", "z", "x"]],
  ["Aïssatou Bah", 35, 33, 94, 20, 9, ["è", "p"]],
  ["Cheikh Fall", 23, 21, 88, 11, 1, ["b", "n", "v"]],
  ["Mariama Camara", 38, 34, 96, 26, 5, ["k"]],
] as const;

async function mockClass(page: Page): Promise<void> {
  await seedProgress(page);
  await signIn(page);
  const members = STUDENTS.map(
    ([name, best, recent, accuracy, lessons, streak, weak], i) => ({
      user_id: `33333333-3333-4333-8333-33333333333${String(i)}`,
      name,
      avatar_url: null,
      joined_at: "2026-11-21T10:05:00Z",
      xp: 300 + lessons * 40,
      streak,
      best_wpm: best,
      recent_wpm: recent,
      accuracy,
      lessons_passed: lessons,
      stars: lessons * 3 - 4,
      week_minutes: 20 + lessons * 3,
      last_played_at: new Date(Date.now() - i * 20 * 3_600_000).toISOString(),
      weak_keys: weak,
    }),
  );
  const day = (ago: number) => {
    const d = new Date();
    d.setDate(d.getDate() - ago);
    return `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const progress = [20, 18, 16, 15, 13, 11, 9, 8, 6, 4, 3, 1, 0].map(
    (ago, i) => ({
      day: day(ago),
      recent_wpm: 18 + i * 2 - (i % 3),
      accuracy: 87 + (i % 4) * 2,
      minutes: 8 + ((i * 7) % 18),
      lessons_passed: 6 + i * 2,
      xp: 120 + i * 40,
    }),
  );
  const routes: [string, unknown][] = [
    ["classes", [CLASS]],
    ["class_members", members],
    ["class_progress", progress],
    [
      "class_assignments",
      [
        {
          id: "44444444-4444-4444-8444-444444444444",
          class_id: CLASS.id,
          kind: "speed",
          lesson_id: null,
          target_wpm: 30,
          target_accuracy: 95,
          due_on: day(-3),
          created_at: "2026-12-10T10:10:00Z",
        },
      ],
    ],
    [
      "class_assignment_done",
      members.slice(0, 4).map((m) => ({
        assignment_id: "44444444-4444-4444-8444-444444444444",
        user_id: m.user_id,
        done_at: new Date().toISOString(),
      })),
    ],
    ["pro_access", []],
    ["certificates", []],
  ];
  for (const [table, json] of routes) {
    await page.route(`${SUPABASE}/rest/v1/${table}**`, (route) =>
      route.fulfill({ json }),
    );
  }
  await page.route(`${SUPABASE}/rest/v1/rpc/**`, (route) =>
    route.fulfill({ json: null }),
  );
}

test("classe : suivi des élèves", async ({ page }) => {
  await mockClass(page);
  await open(page, "#/classes");
  await page
    .getByRole("link", { name: /Bureautique/ })
    .first()
    .click();
  await expect(page.getByText("Moussa Diallo").first()).toBeVisible();
  await page
    .getByRole("heading", { name: "Élèves", exact: true })
    .evaluate((el) => {
      el.scrollIntoView({ block: "start" });
      // Sous l'en-tête collant.
      window.scrollBy(0, -110);
    });
  await shot(page, "class", { content: true });
});

test("classe : fiche d'un élève", async ({ page }) => {
  await mockClass(page);
  await open(
    page,
    `#/classes/${CLASS.id}/33333333-3333-4333-8333-333333333330`,
  );
  await expect(page.getByText("Moussa Diallo").first()).toBeVisible();
  await shot(page, "student", { content: true });
});
