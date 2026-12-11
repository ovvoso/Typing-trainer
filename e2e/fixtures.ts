import { test as base, expect, type Page } from "@playwright/test";

/** Adresse du Supabase simulé (voir `.env.e2e`). */
export const SUPABASE = "https://supabase.e2e.invalid";

interface Options {
  /** L'écran d'accueil de la première visite est déjà passé. */
  welcomed: boolean;
  /** La première leçon (« Placer ses mains ») est déjà faite. */
  handsDone: boolean;
}

/**
 * `page` avec un Supabase simulé : par défaut, personne n'est connecté et
 * les tables n'existent pas. Un test ajoute ses propres réponses avec
 * `page.route`, qui passent avant celles-ci.
 */
export const test = base.extend<Options>({
  welcomed: [true, { option: true }],
  handsDone: [true, { option: true }],
  page: async ({ page, welcomed, handsDone }, run) => {
    await page.route(`${SUPABASE}/**`, (route) => {
      const url = route.request().url();
      if (url.includes("/auth/v1/")) {
        return route.fulfill({
          status: 401,
          json: { code: 401, error_code: "no_authorization", msg: "Non" },
        });
      }
      return route.fulfill({
        status: 404,
        json: { code: "PGRST202", message: "Introuvable" },
      });
    });
    if (welcomed) {
      await page.addInitScript(() => {
        localStorage.setItem("frappe.welcomed", "true");
      });
    }
    if (handsDone) {
      await page.addInitScript(() => {
        if (localStorage.getItem("frappe.lessons") !== null) return;
        localStorage.setItem(
          "frappe.lessons",
          JSON.stringify({
            version: 2,
            data: {
              hands: { passed: true, bestWpm: 0, bestAcc: 100, stars: 3 },
            },
          }),
        );
      });
    }
    await run(page);
  },
});

export { expect };

/** Compte simulé (voir `signIn`). */
export const USER = {
  id: "11111111-1111-4111-8111-111111111111",
  aud: "authenticated",
  role: "authenticated",
  email: "awa@example.com",
  user_metadata: { display_name: "Awa" },
  app_metadata: { provider: "email" },
  created_at: "2026-12-01T00:00:00Z",
};

/**
 * Ouvre l'app déjà connectée : session enregistrée (comme après une
 * connexion) et données du compte vides.
 */
export async function signIn(page: Page): Promise<void> {
  const session = {
    access_token: "jeton",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: "renouvellement",
    user: USER,
  };
  await page.addInitScript((value) => {
    localStorage.setItem("frappe.auth", value);
  }, JSON.stringify(session));
  await page.route(`${SUPABASE}/auth/v1/user**`, (route) =>
    route.fulfill({ json: USER }),
  );
  await page.route(`${SUPABASE}/rest/v1/user_data**`, (route) =>
    route.fulfill({ json: [] }),
  );
}

/** Clavier américain de Playwright : lettres, chiffres et signes ASCII. */
const ASCII = /^[\x20-\x7e]$/;

/**
 * Une touche, avec son événement `keydown` (que l'app écoute). Les lettres
 * absentes du clavier américain (é, ç, ê…) sont envoyées directement :
 * `keyboard.type` ne ferait que les insérer, sans événement clavier.
 */
export async function pressChar(page: Page, char: string): Promise<void> {
  if (ASCII.test(char)) {
    await page.keyboard.press(char === " " ? "Space" : char);
    return;
  }
  await page.evaluate((key) => {
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    );
  }, char);
}

/** Tape tout le texte affiché, comme une personne (sans faute). */
export async function typeShownText(page: Page): Promise<void> {
  const text = await page.getByTestId("typing-text").textContent();
  expect(text).toBeTruthy();
  for (const char of text ?? "") await pressChar(page, char);
}

/** Ouvre une page de l'app par son adresse (`#/…`). */
export async function open(page: Page, hash: string): Promise<void> {
  await page.goto(`/${hash}`);
}

/**
 * Passe le test certifié : quelques mots sans faute, puis la minute file
 * grâce à l'horloge simulée de Playwright (https://playwright.dev/docs/clock).
 */
export async function passCertificateTest(
  page: Page,
  { signedIn = false }: { signedIn?: boolean } = {},
): Promise<void> {
  await page.clock.install();
  await open(page, "#/certificat");
  const name = page.getByLabel("Nom inscrit sur le certificat");
  // Connecté : le nom du compte est inscrit, sans champ à remplir.
  if (signedIn) await expect(name).toBeHidden();
  else await name.fill("Ada Lovelace");
  await page.getByRole("button", { name: "Commencer le test" }).click();
  const text = (await page.getByTestId("typing-text").textContent()) ?? "";
  for (const char of text.slice(0, 40)) await pressChar(page, char);
  await page.clock.runFor(61_000);
}
