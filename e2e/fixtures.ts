import { test as base, expect, type Page } from "@playwright/test";

/** Adresse du Supabase simulé (voir `.env.e2e`). */
export const SUPABASE = "https://supabase.e2e.invalid";

interface Options {
  /** L'écran d'accueil de la première visite est déjà passé. */
  welcomed: boolean;
}

/**
 * `page` avec un Supabase simulé : par défaut, personne n'est connecté et
 * les tables n'existent pas. Un test ajoute ses propres réponses avec
 * `page.route`, qui passent avant celles-ci.
 */
export const test = base.extend<Options>({
  welcomed: [true, { option: true }],
  page: async ({ page, welcomed }, run) => {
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
    await run(page);
  },
});

export { expect };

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
export async function passCertificateTest(page: Page): Promise<void> {
  await page.clock.install();
  await open(page, "#/certificat");
  await page.getByLabel("Nom inscrit sur le certificat").fill("Ada Lovelace");
  await page.getByRole("button", { name: "Commencer le test" }).click();
  const text = (await page.getByTestId("typing-text").textContent()) ?? "";
  for (const char of text.slice(0, 40)) await pressChar(page, char);
  await page.clock.runFor(61_000);
}
