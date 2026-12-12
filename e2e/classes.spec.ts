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
};

/** Serveur simulé : la classe existe déjà, et Moussa l'a rejointe. */
async function mockClasses(page: Page, classes: unknown[]) {
  const joins: unknown[] = [];
  await page.route(`${SUPABASE}/rest/v1/classes**`, (route) =>
    route.fulfill({ json: classes }),
  );
  await page.route(`${SUPABASE}/rest/v1/class_members**`, (route) =>
    route.fulfill({ json: [STUDENT] }),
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
  return joins;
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
