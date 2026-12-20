import type { Page } from "@playwright/test";
import {
  expect,
  open,
  signIn,
  SUPABASE,
  test,
  typeShownText,
} from "./fixtures";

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

test("sans Pro : la première leçon d'un parcours métier est offerte", async ({
  page,
}) => {
  await open(page, "#/lecons");
  await page.getByRole("link", { name: /Parcours métiers/ }).click();
  await expect(
    page.getByRole("heading", { name: "Parcours métiers" }),
  ).toBeVisible();
  for (const title of [
    "Secrétariat et courriers",
    "Saisie de données et chiffres",
    "Programmeur",
    "Études et prise de notes",
  ]) {
    await expect(
      page.getByRole("link", { name: new RegExp(title) }),
    ).toBeVisible();
  }
  await page.getByRole("link", { name: /Secrétariat et courriers/ }).click();
  await expect(
    page.getByRole("link", { name: /Formules de politesse.*à faire/ }),
  ).toBeVisible();
  await expect(
    page.getByText(/Courriels professionnels.*frappe Pro/),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Découvrir frappe Pro" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Continuer le parcours" }).click();
  await typeShownText(page);
  await expect(
    page.getByRole("heading", { name: /Parfait|Leçon terminée/ }),
  ).toBeVisible();

  // La suite est réservée à Pro : retour au parcours.
  await open(page, "#/lecons/metier-secretariat-2");
  await expect(
    page.getByRole("heading", { name: "Secrétariat et courriers" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Formules de politesse.*validée/ }),
  ).toBeVisible();
});

test("avec Pro : la leçon suivante du parcours s'ouvre", async ({ page }) => {
  await asPro(page);
  await page.addInitScript(() => {
    localStorage.setItem(
      "frappe.lessons",
      JSON.stringify({
        version: 2,
        data: {
          "metier-code-1": { passed: true, bestWpm: 20, bestAcc: 97, stars: 1 },
        },
      }),
    );
  });
  await open(page, "#/lecons/metiers-code");
  await expect(
    page.getByRole("heading", { name: "Programmeur" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Découvrir frappe Pro" }),
  ).toBeHidden();
  await page.getByRole("button", { name: "Continuer le parcours" }).click();
  await expect(page.getByText("Parcours métier · Programmeur")).toBeVisible();
});

test("les étapes, l'examen, puis le certificat du parcours", async ({
  page,
}) => {
  await asPro(page);
  await page.addInitScript(() => {
    const done = { passed: true, bestWpm: 30, bestAcc: 97, stars: 2 };
    const data: Record<string, unknown> = {};
    // Certificat obtenu avant l'ajout des leçons 6 à 12 : il reste valable.
    for (let n = 1; n <= 4; n++) data[`metier-secretariat-${String(n)}`] = done;
    data["metier-secretariat-5"] = {
      ...done,
      record: { wpm: 31, accuracy: 96, date: Date.UTC(2026, 11, 13) },
    };
    localStorage.setItem(
      "frappe.lessons",
      JSON.stringify({ version: 2, data }),
    );
  });
  await open(page, "#/lecons/metiers-secretariat");
  for (const stage of [
    "Étape 1 : les bases du métier",
    "Étape 2 : les phrases",
    "Étape 3 : les vrais documents",
    "Examen du parcours",
  ]) {
    await expect(page.getByRole("heading", { name: stage })).toBeVisible();
  }
  await expect(page.getByText(/95 % de précision/)).toBeVisible();

  await page.getByRole("link", { name: "Voir mon certificat" }).click();
  const certificate = page.getByRole("article", {
    name: "Certificat de parcours métier",
  });
  await expect(certificate).toBeVisible();
  await expect(certificate.getByText("Secrétariat et courriers")).toBeVisible();
  await expect(certificate.getByText("31", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /Télécharger/ })).toBeVisible();
});
