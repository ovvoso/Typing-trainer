import type { Page } from "@playwright/test";
import { expect, open, signIn, SUPABASE, test } from "./fixtures";

/** Objectif atteint avant-hier et le jour d'avant, manqué hier. */
async function seedMissedYesterday(page: Page) {
  await page.addInitScript(() => {
    const key = (offset: number) => {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${String(d.getFullYear())}-${month}-${day}`;
    };
    const met = { ms: { test: 600_000 }, met: true };
    localStorage.setItem(
      "frappe.daily",
      JSON.stringify({
        version: 2,
        data: {
          goalMinutes: 10,
          goalUpdatedAt: 0,
          days: { [key(-3)]: met, [key(-2)]: met },
        },
      }),
    );
  });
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

test("sans Pro : la série perdue et l'aperçu des statistiques avancées", async ({
  page,
}) => {
  await seedMissedYesterday(page);
  await open(page, "#/statistiques");
  await expect(page.getByRole("heading", { name: "Ta série" })).toBeVisible();
  await expect(
    page.getByText("Avec frappe Pro, un jour manqué par semaine"),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: /série gelée/ })).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Statistiques avancées" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Découvrir frappe Pro" }),
  ).toHaveAttribute("href", "#/pro");
  await expect(
    page.getByRole("heading", { name: "Mois par mois" }),
  ).toHaveCount(0);
});

test("Pro : le gel protège la série et les statistiques avancées s'ouvrent", async ({
  page,
}) => {
  await asPro(page);
  await seedMissedYesterday(page);
  await open(page, "#/statistiques");
  await expect(page.getByRole("img", { name: /série gelée/ })).toHaveCount(1);
  await expect(
    page.getByText("Gel de série utilisé cette semaine"),
  ).toBeVisible();
  // La série de deux jours continue.
  await expect(page.getByText("jours de série")).toBeVisible();
  await expect(page.getByText("jours de série").locator("..")).toContainText(
    "2",
  );

  await expect(
    page.getByRole("heading", { name: "Mois par mois" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Toutes tes touches" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Mots les plus ratés" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Télécharger (CSV)" }),
  ).toBeVisible();
});
