import { expect, open, test } from "./fixtures";

test("sur téléphone, Clac demande un clavier ; sur ordinateur, rien", async ({
  page,
}, info) => {
  await open(page, "#/entrainement");
  const gate = page.getByRole("heading", { name: "Branche un clavier" });
  if (info.project.name !== "mobile") {
    await expect(page.getByTestId("typing-text")).toBeVisible();
    await expect(gate).toHaveCount(0);
    return;
  }
  await expect(gate).toBeVisible();
  // L'exercice reste en place juste en dessous.
  await expect(page.getByTestId("typing-text")).toBeVisible();
  await page.getByRole("button", { name: "J'ai un clavier" }).click();
  await expect(gate).toHaveCount(0);

  // L'appareil s'en souvient.
  await page.reload();
  await expect(page.getByTestId("typing-text")).toBeVisible();
  await expect(gate).toHaveCount(0);
});

test("sur téléphone, la première touche d'un vrai clavier suffit", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "mobile", "Téléphone seulement");
  await open(page, "#/entrainement");
  const gate = page.getByRole("heading", { name: "Branche un clavier" });
  await expect(gate).toBeVisible();
  await page.keyboard.press("a");
  await expect(gate).toHaveCount(0);
});

test("frappe Pro se trouve hors du menu « Plus »", async ({ page }, info) => {
  await open(page, "#/lecons");
  if (info.project.name === "mobile") {
    await page.getByRole("link", { name: "Découvrir les offres Pro" }).click();
  } else {
    // Grand écran : la carte de la colonne de droite.
    await page.getByRole("link", { name: "Voir les offres" }).click();
  }
  await expect(page).toHaveURL(/#\/pro$/);
  const nav = page.getByRole("navigation", { name: "Sections" });
  await nav.getByRole("button", { name: "Plus", exact: true }).click();
  await expect(nav.getByRole("link", { name: "frappe Pro" })).toHaveCount(0);
});
