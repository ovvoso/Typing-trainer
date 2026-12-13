import type { Page } from "@playwright/test";
import { expect, open, signIn, SUPABASE, test, USER } from "./fixtures";

const CLASS = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Bureautique du soir",
  owner_name: "Awa",
  code: "ABCDEFGH",
  owner_id: USER.id,
  created_at: "2026-12-12T10:00:00Z",
};

const STUDENT = {
  user_id: "33333333-3333-4333-8333-333333333333",
  name: "Moussa",
  avatar_url: null,
  joined_at: "2026-12-12T10:05:00Z",
  xp: 340,
  streak: 4,
  best_wpm: 38,
  recent_wpm: 31,
  accuracy: 94,
  lessons_passed: 12,
  stars: 30,
  week_minutes: 45,
  last_played_at: new Date().toISOString(),
  weak_keys: ["q", "m", "é"],
};

/** Historique de Moussa : quelques jours sur les deux dernières semaines. */
function progress() {
  const day = (ago: number) => {
    const d = new Date();
    d.setDate(d.getDate() - ago);
    return `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  return [12, 10, 9, 6, 5, 3, 1, 0].map((ago, i) => ({
    day: day(ago),
    recent_wpm: 18 + i * 2,
    accuracy: 86 + (i % 4) * 2,
    minutes: 5 + ((i * 7) % 20),
    lessons_passed: 4 + i,
    xp: 100 + i * 30,
  }));
}

/** Serveur simulé : la classe existe déjà, et Moussa l'a rejointe. */
const HOMEWORK = {
  id: "44444444-4444-4444-8444-444444444444",
  class_id: CLASS.id,
  kind: "speed",
  lesson_id: null,
  target_wpm: 30,
  target_accuracy: 95,
  due_on: null,
  created_at: "2026-12-12T10:10:00Z",
};

/** Droits du compte : formateur avec l'offre Classe active. */
const TEACHER_ACCESS = {
  pro_until: "2999-01-01T00:00:00Z",
  plan: null,
  pro_source: "class",
  class_until: "2999-01-01T00:00:00Z",
  class_plan: "class_yearly",
  class_owner: true,
  class_member: false,
};

const NO_ACCESS = {
  pro_until: null,
  plan: null,
  pro_source: null,
  class_until: null,
  class_plan: null,
  class_owner: false,
  class_member: false,
};

async function mockClasses(
  page: Page,
  classes: unknown[],
  homework: { assignments?: unknown[]; done?: unknown[] } = {},
  access: object = TEACHER_ACCESS,
) {
  const joins: unknown[] = [];
  const assigned: unknown[] = [];
  await page.route(`${SUPABASE}/rest/v1/rpc/access_status`, (route) =>
    route.fulfill({ json: access }),
  );
  await page.route(`${SUPABASE}/rest/v1/certificates**`, (route) =>
    route.fulfill({ json: [] }),
  );
  await page.route(`${SUPABASE}/rest/v1/class_assignments**`, (route) =>
    route.fulfill({ json: homework.assignments ?? [] }),
  );
  await page.route(`${SUPABASE}/rest/v1/class_assignment_done**`, (route) =>
    route.fulfill({ json: homework.done ?? [] }),
  );
  await page.route(`${SUPABASE}/rest/v1/rpc/class_assign`, (route) => {
    assigned.push(route.request().postDataJSON());
    return route.fulfill({ json: HOMEWORK });
  });
  await page.route(`${SUPABASE}/rest/v1/classes**`, (route) =>
    route.fulfill({ json: classes }),
  );
  await page.route(`${SUPABASE}/rest/v1/class_members**`, (route) =>
    route.fulfill({ json: [STUDENT] }),
  );
  await page.route(`${SUPABASE}/rest/v1/class_progress**`, (route) =>
    route.fulfill({ json: progress() }),
  );
  await page.route(`${SUPABASE}/rest/v1/rpc/class_create`, (route) =>
    route.fulfill({ json: CLASS }),
  );
  await page.route(`${SUPABASE}/rest/v1/rpc/class_join`, (route) => {
    joins.push(route.request().postDataJSON());
    return route.fulfill({
      json: { ...CLASS, owner_id: "t2", owner_name: "M. Diallo" },
    });
  });
  await page.route(`${SUPABASE}/rest/v1/rpc/class_sync`, (route) =>
    route.fulfill({ json: 1 }),
  );
  return Object.assign(joins, { assigned });
}

test("sans compte, une invitation garde son code", async ({ page }) => {
  await open(page, "#/classes/rejoindre/abcdefgh");
  await expect(
    page.getByRole("heading", { level: 1, name: "Classes" }),
  ).toBeVisible();
  await expect(page.getByText("Code de la classe : ABCD-EFGH")).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("link", { name: "Se connecter" }),
  ).toBeVisible();

  // Une fois connecté, le code est déjà rempli.
  await signIn(page);
  await mockClasses(page, []);
  await open(page, "#/classes");
  // Changement d'adresse sans rechargement : recharger applique la session.
  await page.reload();
  await expect(page.getByLabel("Code de la classe")).toHaveValue("ABCD-EFGH");
});

test("un élève rejoint une classe par son lien", async ({ page }) => {
  await signIn(page);
  const joins = await mockClasses(page, []);
  await open(page, "#/classes/rejoindre/ABCDEFGH");
  await page.getByRole("button", { name: "Rejoindre" }).click();
  await expect.poll(() => joins.length).toBe(1);
  expect(joins[0]).toMatchObject({ p_code: "ABCDEFGH", p_name: "Awa" });
  await expect(page).toHaveURL(/#\/classes$/);
});

test("le formateur crée une classe et suit ses élèves", async ({ page }) => {
  await signIn(page);
  await mockClasses(page, [CLASS]);
  await open(page, "#/classes");
  await page.getByLabel("Nouvelle classe").fill("Bureautique du soir");
  await page.getByRole("button", { name: "Créer" }).click();

  await expect(page).toHaveURL(new RegExp(`#/classes/${CLASS.id}$`));
  await expect(
    page.getByRole("heading", { level: 1, name: "Bureautique du soir" }),
  ).toBeVisible();
  await expect(page.getByText("ABCD-EFGH").first()).toBeVisible();
  const row = page.getByRole("row", { name: /Moussa/ });
  await expect(row).toContainText("31");
  await expect(row).toContainText("94");

  // Le tableau défile dans son cadre : la page ne déborde pas sur mobile.
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.csv$/);
});

test("la fiche d'un élève montre ses courbes et ses touches", async ({
  page,
}, info) => {
  await signIn(page);
  await mockClasses(page, [CLASS]);
  await open(page, `#/classes/${CLASS.id}`);
  await page.getByRole("link", { name: "Moussa" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Moussa" }),
  ).toBeVisible();
  const keys = page.getByRole("list").filter({ hasText: "q" });
  await expect(keys.getByRole("listitem")).toHaveText(["q", "m", "é"]);
  await expect(page.getByRole("img")).toHaveCount(3);
  await expect(
    page.getByRole("img", { name: /Vitesse \(moyenne/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `test-results/student-${info.project.name}.png`,
    fullPage: true,
  });
});

test("le formateur donne un devoir et voit qui l'a fait", async ({ page }) => {
  await signIn(page);
  const { assigned } = await mockClasses(page, [CLASS], {
    assignments: [HOMEWORK],
    done: [
      {
        assignment_id: HOMEWORK.id,
        user_id: STUDENT.user_id,
        done_at: "2026-12-12T11:00:00Z",
        wpm: 31,
        accuracy: 96,
      },
    ],
  });
  await open(page, `#/classes/${CLASS.id}`);
  const homework = page.getByRole("region", { name: "Devoirs" });
  await expect(
    homework.getByText("Une partie à 30 mpm avec 95 % de précision"),
  ).toBeVisible();
  await expect(homework.getByText("1/1 faits")).toBeVisible();

  await homework.getByRole("radio", { name: "Une leçon" }).click();
  await homework.getByLabel("Leçon à réussir").selectOption({ index: 3 });
  await homework.getByRole("button", { name: "Donner le devoir" }).click();
  await expect.poll(() => assigned.length).toBe(1);
  expect(assigned[0]).toMatchObject({ p_class: CLASS.id, p_kind: "lesson" });
});

test("l'élève voit ses devoirs en haut des leçons", async ({ page }) => {
  await signIn(page);
  const joined = { ...CLASS, owner_id: "t2", owner_name: "M. Diallo" };
  await mockClasses(page, [joined], { assignments: [HOMEWORK] });
  await open(page, "#/classes");
  const item = page.getByText("Une partie à 30 mpm avec 95 % de précision");
  await expect(item).toBeVisible();

  await open(page, "#/lecons");
  const card = page.getByRole("region", { name: "Devoirs de ta classe" });
  await expect(card.getByText(/30 mpm avec 95 %/)).toBeVisible();
  await expect(card.getByRole("link", { name: "Faire" })).toHaveAttribute(
    "href",
    "#/entrainement",
  );
});

test("sans offre Classe : pas de menu Classes, l'offre est proposée", async ({
  page,
}) => {
  await signIn(page);
  await mockClasses(page, [], {}, NO_ACCESS);
  await open(page, "#/lecons");
  const nav = page.getByRole("navigation", { name: "Sections" });
  await nav.getByRole("button", { name: "Plus", exact: true }).click();
  await expect(nav.getByRole("link", { name: "Réglages" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Classes" })).toHaveCount(0);
  await nav.getByRole("button", { name: "Plus", exact: true }).click();

  // Une invitation reste ouverte à tous ; créer une classe demande l'offre.
  await open(page, "#/classes");
  await expect(page.getByLabel("Code de la classe")).toBeVisible();
  await expect(page.getByLabel("Nouvelle classe")).toHaveCount(0);
  await page.getByRole("link", { name: "Voir l'offre Classe" }).click();
  await expect(
    page.getByRole("heading", { level: 2, name: "Offre Classe" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 3, name: "Classe mensuel" }),
  ).toBeVisible();
});

test("avec l'offre Classe, le menu Classes apparaît", async ({ page }) => {
  await signIn(page);
  await mockClasses(page, [CLASS]);
  await open(page, "#/lecons");
  const nav = page.getByRole("navigation", { name: "Sections" });
  await nav.getByRole("button", { name: "Plus", exact: true }).click();
  await nav.getByRole("link", { name: "Classes" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Classes" }),
  ).toBeVisible();
  await expect(page.getByText("Bureautique du soir")).toBeVisible();
});
