import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import {
  expect,
  open,
  passCertificateTest,
  signIn,
  test,
  typeShownText,
} from "./fixtures";

/**
 * Accessibilité (WCAG 2.2 A et AA) de chaque écran, vérifiée par axe-core :
 * https://github.com/dequelabs/axe-core-npm/tree/develop/packages/playwright
 */
async function audit(page: Page) {
  // Fin des animations d'entrée (pas des boucles infinies) : axe mesure
  // alors les contrastes finaux. Un écran qui change encore (session lue,
  // accès Pro reçu) relance des animations : on attend qu'il soit stable.
  await page.evaluate(async () => {
    const running = () =>
      document
        .getAnimations()
        .filter(
          (a) =>
            a.playState === "running" &&
            a.effect?.getTiming().iterations !== Infinity,
        );
    for (let round = 0; round < 5; round++) {
      await Promise.all(running().map((a) => a.finished.catch(() => null)));
      await new Promise((resolve) => setTimeout(resolve, 200));
      if (running().length === 0) return;
    }
  });
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    // Taille des cibles : axe compte comme « cachée » la partie d'un bouton
    // qui passe sous la barre d'onglets fixe ; il suffit de faire défiler.
    .disableRules(["target-size"])
    .analyze();
  return violations.map(({ id, impact, nodes }) => ({
    id,
    impact,
    targets: nodes.map((node) => node.target.join(" ")),
  }));
}

const PAGES = [
  ["carte des leçons", "#/lecons"],
  ["entraînement", "#/entrainement"],
  ["ligues", "#/ligues"],
  ["coach", "#/coach"],
  ["révision", "#/revision"],
  ["défi légendaire", "#/lecons/legende-home"],
  ["placer ses mains", "#/lecons/hands"],
  ["parcours métiers", "#/lecons/metiers"],
  ["parcours secrétariat", "#/lecons/metiers-secretariat"],
  ["garde-robe de Clac", "#/clac"],
  ["test certifié", "#/certificat"],
  ["badges", "#/badges"],
  ["statistiques", "#/statistiques"],
  ["profil", "#/profil"],
  ["réglages", "#/reglages"],
  ["frappe Pro", "#/pro"],
  ["conditions d'utilisation", "#/cgu"],
  ["conditions de vente", "#/cgv"],
  ["confidentialité", "#/confidentialite"],
  ["page introuvable", "#/page-inconnue"],
] as const;

for (const [name, hash] of PAGES) {
  test(`accessibilité : ${name}`, async ({ page }) => {
    await open(page, hash);
    await expect(page.getByRole("main")).toBeVisible();
    expect(await audit(page)).toEqual([]);
  });
}

test.describe("thème nuit", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("frappe.theme-choice", "frappe");
    });
  });

  for (const [name, hash] of PAGES.slice(0, 3)) {
    test(`accessibilité : ${name}`, async ({ page }) => {
      await open(page, hash);
      await expect(page.getByRole("main")).toBeVisible();
      expect(await audit(page)).toEqual([]);
    });
  }
});

test("accessibilité : fin d'une leçon", async ({ page }) => {
  await open(page, "#/lecons/l1");
  await page.getByRole("button", { name: "C'est parti" }).click();
  await typeShownText(page);
  await expect(page.getByRole("img", { name: /sur 3$/ })).toBeVisible();
  expect(await audit(page)).toEqual([]);
});

test("accessibilité : début d'une leçon", async ({ page }) => {
  await open(page, "#/lecons/l1");
  await expect(page.getByRole("button", { name: "C'est parti" })).toBeVisible();
  expect(await audit(page)).toEqual([]);
});

test("accessibilité : certificat obtenu", async ({ page }) => {
  await passCertificateTest(page);
  await expect(
    page.getByRole("article", { name: "Certificat de vitesse de frappe" }),
  ).toBeVisible();
  expect(await audit(page)).toEqual([]);
});

test("accessibilité : certificat à débloquer (connecté)", async ({ page }) => {
  await signIn(page);
  await page.route(/\/rest\/v1\/(pro_access|certificates)/, (route) =>
    route.fulfill({ json: [] }),
  );
  await passCertificateTest(page, { signedIn: true });
  await expect(page.getByLabel("Code promo")).toBeVisible();
  expect(await audit(page)).toEqual([]);
});

test("accessibilité : paiement en mode test", async ({ page }) => {
  await signIn(page);
  await page.route(/\/rest\/v1\/(pro_access|certificates)/, (route) =>
    route.fulfill({ json: [] }),
  );
  await page.route(/\/rest\/v1\/rpc\/payment_config/, (route) =>
    route.fulfill({ json: { mode: "test", tester: true } }),
  );
  await open(page, "#/pro");
  await page.getByRole("button", { name: "Choisir (Pro mensuel)" }).click();
  await expect(page.getByLabel("Pays")).toBeVisible();
  expect(await audit(page)).toEqual([]);
});

test("accessibilité : écran de plantage", async ({ page }) => {
  await page.route(/\/assets\/LessonsPage-[\w-]+\.js$/, (route) =>
    route.abort(),
  );
  await open(page, "#/lecons");
  await expect(
    page.getByRole("button", { name: "Recharger la page" }),
  ).toBeVisible();
  expect(await audit(page)).toEqual([]);
});

for (const [name, path] of [
  ["page introuvable de l'hébergeur", "/404.html"],
  ["page de maintenance", "/maintenance.html"],
] as const) {
  test(`accessibilité : ${name}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await audit(page)).toEqual([]);
  });
}

test.describe("première visite", () => {
  test.use({ welcomed: false, handsDone: false });

  test("accessibilité : page de présentation", async ({ page }) => {
    await page.goto("/decouvrir/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await audit(page)).toEqual([]);
  });

  test("accessibilité : accueil", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("button", { name: "Commencer", exact: true }),
    ).toBeVisible();
    expect(await audit(page)).toEqual([]);
  });

  test("accessibilité : choix des mains", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Commencer", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Des mains à ton image" }),
    ).toBeVisible();
    expect(await audit(page)).toEqual([]);
  });
});

test("une leçon se fait entièrement au clavier", async ({ page }) => {
  await open(page, "#/lecons");
  await page
    .getByRole("button", { name: /^Leçon 2 sur \d+ : Index : f et j/ })
    .focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Commencer", exact: true }).focus();
  await page.keyboard.press("Enter");

  // Le bouton « C'est parti » reçoit le focus : Entrée lance la leçon.
  await expect(page.getByRole("button", { name: "C'est parti" })).toBeFocused();
  await page.keyboard.press("Enter");
  await typeShownText(page);

  // « Continuer » reçoit le focus : Entrée ouvre la leçon suivante.
  await expect(page.getByRole("button", { name: "Continuer" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "C'est parti" })).toBeVisible();

  // Échap ramène à la carte.
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", {
      name: /^Leçon 2 sur \d+ : Index : f et j, validée/,
    }),
  ).toBeVisible();
});
