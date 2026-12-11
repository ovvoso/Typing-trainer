import { expect, open, test } from "./fixtures";

for (const [hash, title] of [
  ["#/cgu", "Conditions d'utilisation"],
  ["#/cgv", "Conditions de vente"],
  ["#/confidentialite", "Politique de confidentialité"],
] as const) {
  test(`page légale : ${title}`, async ({ page }) => {
    await open(page, hash);
    await expect(
      page.getByRole("heading", { level: 1, name: title }),
    ).toBeVisible();
    await expect(page.getByText(/^Dernière mise à jour :/)).toBeVisible();
  });
}

test("les réglages mènent aux textes légaux", async ({ page }) => {
  await open(page, "#/reglages");
  await page
    .getByRole("navigation", { name: "Informations légales" })
    .getByRole("link", { name: "Confidentialité" })
    .click();
  await expect(page).toHaveURL(/#\/confidentialite$/);
  await expect(
    page.getByRole("heading", { name: "Politique de confidentialité" }),
  ).toBeVisible();
});

test("l'inscription renvoie aux conditions", async ({ page }) => {
  await open(page, "#/profil");
  await expect(
    page.getByRole("link", { name: "conditions d'utilisation" }),
  ).toHaveAttribute("href", "#/cgu");
  await expect(
    page.getByRole("link", { name: "politique de confidentialité" }),
  ).toHaveAttribute("href", "#/confidentialite");
});
