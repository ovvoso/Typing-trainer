import { expect, open, test } from "./fixtures";

const NOT_FOUND = { level: 1, name: "Cette page s'est envolée" } as const;

test("une adresse inconnue de l'app mène à la page introuvable", async ({
  page,
}) => {
  await open(page, "#/page-inconnue");
  await expect(page.getByRole("heading", NOT_FOUND)).toBeVisible();
  await page.getByRole("button", { name: "Retour aux leçons" }).click();
  await expect(page).toHaveURL(/\/#\/lecons$/);
  await expect(page.getByRole("heading", NOT_FOUND)).toBeHidden();
});

test("une leçon qui n'existe pas mène à la page introuvable", async ({
  page,
}) => {
  await open(page, "#/lecons/l9999");
  await expect(page.getByRole("heading", NOT_FOUND)).toBeVisible();
});

test("un chemin inconnu mène à la page introuvable, puis à l'app", async ({
  page,
}) => {
  await page.goto("/ancienne/page");
  await expect(page.getByRole("heading", NOT_FOUND)).toBeVisible();
  await page.getByRole("button", { name: "Retour aux leçons" }).click();
  await expect(page).toHaveURL(/:\d+\/#\/lecons$/);
  await expect(page.getByRole("heading", NOT_FOUND)).toBeHidden();
});

test("la page introuvable de l'hébergeur mène à l'app", async ({ page }) => {
  await page.goto("/404.html");
  await expect(page.getByRole("heading", NOT_FOUND)).toBeVisible();
  await page.getByRole("link", { name: "Ouvrir frappe", exact: true }).click();
  await expect(page).toHaveURL(/:\d+\/(#\/lecons)?$/);
});

test("la page de maintenance propose de réessayer", async ({ page }) => {
  await page.goto("/maintenance.html");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "frappe fait une petite pause",
    }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Réessayer" })).toHaveAttribute(
    "href",
    "/",
  );
});

test("une page qui ne se charge pas affiche l'écran de plantage", async ({
  page,
}) => {
  // Morceau de la carte des leçons injoignable (hors ligne, ancienne version).
  await page.route(/\/assets\/LessonsPage-[\w-]+\.js$/, (route) =>
    route.abort(),
  );
  await open(page, "#/lecons");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Clac n'arrive pas à charger la suite",
    }),
  ).toBeVisible();

  // Connexion revenue : recharger suffit.
  await page.unroute(/\/assets\/LessonsPage-[\w-]+\.js$/);
  await page.getByRole("button", { name: "Recharger la page" }).click();
  await expect(
    page.getByRole("heading", { name: "Clac n'arrive pas à charger la suite" }),
  ).toBeHidden();
  await expect(
    page.getByRole("button", { name: /^Leçon 2 sur \d+ : Index : f et j/ }),
  ).toBeVisible();
});
