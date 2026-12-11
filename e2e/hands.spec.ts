import { expect, open, pressChar, test } from "./fixtures";

test.use({ handsDone: false });

test("la première leçon apprend à placer ses mains", async ({ page }) => {
  await open(page, "#/lecons");
  await page
    .getByRole("button", { name: /^Leçon 1 sur \d+ : Placer ses mains/ })
    .click();
  await page.getByRole("button", { name: "Commencer", exact: true }).click();

  await expect(
    page.getByRole("heading", { name: "Bien installé" }),
  ).toBeVisible();
  const next = page.getByRole("button", { name: "Suivant" });
  await next.click();

  // Repères : F puis J.
  await expect(
    page.getByRole("heading", { name: "Les repères" }),
  ).toBeVisible();
  await expect(next).toBeDisabled();
  await pressChar(page, "a");
  await expect(page.getByText("Pas celle-là !")).toBeVisible();
  await pressChar(page, "f");
  await pressChar(page, "j");
  await expect(page.getByText("Bravo, c'est tout bon !")).toBeVisible();
  await next.click();

  // Position de repos : q s d f j k l m (AZERTY).
  for (const char of "qsdfjklm") await pressChar(page, char);
  await next.click();

  await expect(
    page.getByRole("heading", { name: "Chaque doigt sa colonne" }),
  ).toBeVisible();
  await next.click();

  await pressChar(page, " ");
  await pressChar(page, " ");
  await next.click();

  // Dernier exercice : on peut le passer sans clavier.
  await page.getByRole("button", { name: /passer/ }).click();
  await page.getByRole("button", { name: "Terminer" }).click();
  await expect(
    page.getByRole("heading", { name: "Mains en place !" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "La carte" }).click();
  await expect(
    page.getByRole("button", {
      name: /^Leçon 1 sur \d+ : Placer ses mains, validée/,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: /^Leçon 2 sur \d+ : Index : f et j.*à faire maintenant$/,
    }),
  ).toBeVisible();
});
