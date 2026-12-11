import type { Page } from "@playwright/test";
import {
  expect,
  open,
  pressChar,
  signIn,
  SUPABASE,
  test,
  typeShownText,
} from "./fixtures";

/** Leçons du premier chapitre (rangée de repos), toutes validées. */
const HOME = [
  "l1",
  "home-gh",
  "l2",
  "home-sl",
  "l3",
  "home-review",
  "home-rhythm",
  "home-test",
];

async function seedHomeDone(page: Page) {
  const data = Object.fromEntries(
    HOME.map((id) => [
      id,
      { passed: true, bestWpm: 20, bestAcc: 96, stars: 2 },
    ]),
  );
  await page.addInitScript(
    (value) => {
      localStorage.setItem("frappe.lessons", value);
    },
    JSON.stringify({ version: 2, data }),
  );
}

async function asPro(page: Page) {
  await signIn(page);
  await page.route(`${SUPABASE}/rest/v1/pro_access**`, (route) =>
    route.fulfill({
      json: [{ pro_until: "2030-01-01T00:00:00+00:00", plan: "yearly" }],
    }),
  );
  await page.route(`${SUPABASE}/rest/v1/certificates**`, (route) =>
    route.fulfill({ json: [] }),
  );
}

const legendNode = (page: Page) =>
  page.getByRole("link", {
    name: /^Défi légendaire : Les touches de repos/,
  });

test("sans Pro : le défi légendaire mène à frappe Pro", async ({ page }) => {
  await seedHomeDone(page);
  await open(page, "#/lecons");
  await expect(legendNode(page)).toHaveAccessibleName(/avec frappe Pro$/);
  await legendNode(page).click();
  await expect(
    page.getByRole("heading", { name: "Les touches de repos légendaire" }),
  ).toBeVisible();
  await expect(page.getByText("Aucune faute permise")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Découvrir frappe Pro" }),
  ).toHaveAttribute("href", "#/pro");
  await expect(
    page.getByRole("button", { name: "Relever le défi" }),
  ).toHaveCount(0);
});

test("chapitre pas terminé : le défi reste fermé", async ({ page }) => {
  await open(page, "#/lecons");
  await expect(legendNode(page)).toHaveAccessibleName(/verrouillé$/);
  await open(page, "#/lecons/legende-home");
  await expect(
    page.getByText("Valide toutes les leçons du chapitre"),
  ).toBeVisible();
});

test("Pro : une faute arrête le défi", async ({ page }) => {
  await asPro(page);
  await seedHomeDone(page);
  await open(page, "#/lecons/legende-home");
  await page.getByRole("button", { name: "Relever le défi" }).click();
  await expect(page.getByText("aucune faute permise")).toBeVisible();
  const text = (await page.getByTestId("typing-text").textContent()) ?? "";
  await pressChar(page, text.startsWith("z") ? "y" : "z");
  await expect(page.getByRole("heading", { name: "Une faute…" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Réessayer" })).toBeVisible();
});

test("Pro : un défi sans faute couronne le chapitre", async ({ page }) => {
  await asPro(page);
  await seedHomeDone(page);
  await open(page, "#/lecons");
  await expect(legendNode(page)).toHaveAccessibleName(/ouvert$/);
  await legendNode(page).click();
  await page.getByRole("button", { name: "Relever le défi" }).click();
  await typeShownText(page);
  await expect(
    page.getByRole("heading", { name: "Légendaire !" }),
  ).toBeVisible();
  await expect(
    page.getByText("Les touches de repos légendaire", { exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "La carte", exact: true }).click();
  await expect(legendNode(page)).toHaveAccessibleName(/réussi$/);
  await open(page, "#/badges");
  await expect(page.getByRole("region", { name: "Légendes" })).toBeVisible();
});

test("Pro : le temps écoulé arrête le défi", async ({ page }) => {
  await page.clock.install();
  await asPro(page);
  await seedHomeDone(page);
  await open(page, "#/lecons/legende-home");
  await page.getByRole("button", { name: "Relever le défi" }).click();
  const text = (await page.getByTestId("typing-text").textContent()) ?? "";
  await pressChar(page, text.charAt(0));
  await expect(page.getByText(/\d+ s restantes/)).toBeVisible();
  await page.clock.fastForward("10:00");
  await expect(
    page.getByRole("heading", { name: "Temps écoulé" }),
  ).toBeVisible();
});
