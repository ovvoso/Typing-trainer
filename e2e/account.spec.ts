import type { Page } from "@playwright/test";
import { expect, SUPABASE, test } from "./fixtures";

const USER = {
  id: "11111111-1111-4111-8111-111111111111",
  aud: "authenticated",
  role: "authenticated",
  email: "awa@example.com",
  user_metadata: { display_name: "Awa" },
  app_metadata: { provider: "email" },
  created_at: "2026-12-01T00:00:00Z",
};

test.use({ welcomed: false, handsDone: false });

async function openSignIn(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "J'ai déjà un compte" }).click();
}

test("inscription : demande de confirmer l'adresse", async ({ page }) => {
  let sent: unknown = null;
  await page.route(`${SUPABASE}/auth/v1/signup**`, async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({ json: { ...USER, identities: [{ id: USER.id }] } });
  });

  await openSignIn(page);
  await page.getByRole("button", { name: "Créer mon profil" }).click();
  await page.getByLabel("Ton nom ou pseudo").fill("Awa");
  await page.getByLabel("Adresse e-mail").fill(USER.email);
  await page.getByLabel("Mot de passe", { exact: true }).fill("frappe2026");
  await page.getByRole("button", { name: "Créer mon profil" }).click();

  await expect(page.getByText("Plus qu'une étape !")).toBeVisible();
  expect(sent).toMatchObject({
    email: USER.email,
    password: "frappe2026",
    data: { display_name: "Awa" },
  });
});

test("connexion puis déconnexion", async ({ page }) => {
  await page.route(`${SUPABASE}/auth/v1/token**`, (route) =>
    route.fulfill({
      json: {
        access_token: "jeton",
        token_type: "bearer",
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        refresh_token: "renouvellement",
        user: USER,
      },
    }),
  );
  await page.route(`${SUPABASE}/auth/v1/user**`, (route) =>
    route.fulfill({ json: USER }),
  );
  await page.route(`${SUPABASE}/auth/v1/logout**`, (route) =>
    route.fulfill({ status: 204 }),
  );
  await page.route(`${SUPABASE}/rest/v1/user_data**`, (route) =>
    route.fulfill({ json: [] }),
  );

  await openSignIn(page);
  await page.getByLabel("Adresse e-mail").fill(USER.email);
  await page.getByLabel("Mot de passe", { exact: true }).fill("frappe2026");
  await page.getByRole("button", { name: "Se connecter" }).first().click();

  const account = page.getByRole("button", { name: "Compte de Awa" });
  await expect(account.first()).toBeVisible();

  await account.first().click();
  await page.getByRole("menuitem", { name: "Se déconnecter" }).click();
  // Appareil sans progrès : retour à l'écran d'accueil.
  await expect(
    page.getByRole("button", { name: "J'ai déjà un compte" }),
  ).toBeVisible();
});

test.describe("app déjà ouverte", () => {
  test.use({ welcomed: true, handsDone: true });

  test("« Se connecter » ouvre la connexion, et le profil revient aux réglages", async ({
    page,
  }) => {
    await page.goto("/#/reglages");
    await page.getByRole("link", { name: "Se connecter" }).first().click();
    await expect(page).toHaveURL(/#\/connexion$/);
    await expect(
      page.getByRole("button", { name: "Se connecter", exact: true }),
    ).toBeVisible();
    await expect(page.getByLabel("Ton nom ou pseudo")).toHaveCount(0);

    await page.getByRole("button", { name: "Réglages" }).click();
    await expect(page).toHaveURL(/#\/reglages$/);
  });
});
