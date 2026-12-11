import { expect, open, test, typeShownText } from "./fixtures";

test.describe("première visite", () => {
  test.use({ welcomed: false, handsDone: false });

  test("l'accueil mène à la carte des leçons", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Salut, moi c'est Clac")).toBeVisible();
    await page.getByRole("button", { name: "Commencer", exact: true }).click();

    // Des mains à son image : homme ou femme, couleur de peau.
    await expect(
      page.getByRole("heading", { name: "Des mains à ton image" }),
    ).toBeVisible();
    await page.getByRole("radio", { name: "Une femme" }).click();
    await page.getByRole("radio", { name: "Clair" }).click();
    await expect(page.getByRole("radio", { name: "Une femme" })).toBeChecked();
    await page.getByRole("button", { name: "Continuer" }).click();
    expect(
      await page.evaluate(() => localStorage.getItem("frappe.hands-type")),
    ).toBe("femme");
    await expect(
      page.getByRole("button", {
        name: /^Leçon 1 sur \d+ : .*à faire maintenant$/,
      }),
    ).toBeVisible();
  });
});

test("une leçon réussie débloque la suivante", async ({ page }) => {
  await open(page, "#/lecons");
  await page
    .getByRole("button", { name: /^Leçon 2 sur \d+ : Index : f et j/ })
    .click();
  await page.getByRole("button", { name: "Commencer", exact: true }).click();
  await page.getByRole("button", { name: "C'est parti" }).click();

  await typeShownText(page);

  await expect(
    page.getByRole("heading", { name: /Parfait|Leçon terminée/ }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: /sur 3$/ })).toBeVisible();
  await expect(
    page.getByText("La leçon suivante est débloquée."),
  ).toBeVisible();

  // Retour à la carte : la leçon 1 est validée, la 2 est la prochaine.
  await open(page, "#/lecons");
  await expect(
    page.getByRole("button", {
      name: /^Leçon 2 sur \d+ : Index : f et j, validée/,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: /^Leçon 3 sur \d+ : .*à faire maintenant$/,
    }),
  ).toBeVisible();

  // Les progrès survivent à un rechargement.
  await page.reload();
  await expect(
    page.getByRole("button", {
      name: /^Leçon 2 sur \d+ : Index : f et j, validée/,
    }),
  ).toBeVisible();
});

test("une leçon verrouillée ne s'ouvre pas par son adresse", async ({
  page,
}) => {
  // « l2 » : troisième leçon du premier chapitre, pas encore débloquée.
  await open(page, "#/lecons/l2");
  await expect(
    page.getByRole("button", { name: /à faire maintenant$/ }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "C'est parti" })).toHaveCount(
    0,
  );
});
