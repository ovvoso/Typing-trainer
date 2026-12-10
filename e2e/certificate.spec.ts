import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import {
  expect,
  passCertificateTest,
  signIn,
  SUPABASE,
  test,
} from "./fixtures";

/**
 * Serveur Pro simulé : aucun abonnement ; un code promo « AMIS2026 »
 * débloque le certificat envoyé, qui apparaît ensuite dans `certificates`.
 */
async function mockPro(page: Page) {
  const unlocked: { code: string }[] = [];
  const sent: unknown[] = [];
  await page.route(`${SUPABASE}/rest/v1/pro_access**`, (route) =>
    route.fulfill({ json: [] }),
  );
  await page.route(`${SUPABASE}/rest/v1/certificates**`, (route) =>
    route.fulfill({ json: unlocked }),
  );
  await page.route(`${SUPABASE}/rest/v1/rpc/redeem_promo`, (route) => {
    const body = route.request().postDataJSON() as {
      p_code: string;
      p_certificate: { code: string } | null;
    };
    sent.push(body);
    if (body.p_code !== "AMIS2026" || !body.p_certificate) {
      return route.fulfill({ json: { status: "invalid" } });
    }
    unlocked.push({ code: body.p_certificate.code });
    return route.fulfill({
      json: {
        status: "ok",
        grants: "certificate",
        pro_until: null,
        certificate: body.p_certificate.code,
      },
    });
  });
  return sent;
}

/** Connecté, test réussi, certificat débloqué avec un code promo. */
async function unlockedCertificate(page: Page) {
  await signIn(page);
  await mockPro(page);
  await passCertificateTest(page, { signedIn: true });
  await page.getByLabel("Code promo").fill("amis2026");
  await page.getByRole("button", { name: "Utiliser" }).click();
}

test("le test certifié donne un certificat à son nom", async ({ page }) => {
  await passCertificateTest(page);
  const certificate = page.getByRole("article", {
    name: "Certificat de vitesse de frappe",
  });
  await expect(certificate).toBeVisible();
  await expect(certificate.getByText("Ada Lovelace")).toBeVisible();
  await expect(certificate).toContainText(
    "pour avoir tapé pendant une minute un texte français, accents et ponctuation compris, au clavier AZERTY",
  );
  await expect(certificate.getByText(/^FRP-\w{4}-\w{4}$/)).toBeVisible();
  // Pas encore débloqué : aperçu, et connexion demandée pour le télécharger.
  await expect(certificate.getByText("Aperçu, non débloqué")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Télécharger l'image" }),
  ).toHaveCount(0);
  await expect(
    page
      .getByRole("region", { name: "Débloque ton certificat" })
      .getByRole("link", { name: "Se connecter" }),
  ).toBeVisible();
});

test("un code promo faux est refusé", async ({ page }) => {
  await signIn(page);
  const sent = await mockPro(page);
  await passCertificateTest(page, { signedIn: true });
  await page.getByLabel("Code promo").fill("FAUX-CODE");
  await page.getByRole("button", { name: "Utiliser" }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "Ce code n'est pas valide ou a expiré.",
  );
  expect(sent).toEqual([
    {
      p_code: "FAUX-CODE",
      p_certificate: expect.objectContaining({ name: "Awa" }) as unknown,
    },
  ]);
});

test("un code promo débloque le certificat", async ({ page }) => {
  await unlockedCertificate(page);
  const certificate = page.getByRole("article", {
    name: "Certificat de vitesse de frappe",
  });
  await expect(certificate.getByText("Awa")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Télécharger l'image" }),
  ).toBeVisible();
  await expect(certificate.getByText("Aperçu, non débloqué")).toHaveCount(0);
});

test("le certificat se télécharge en image", async ({ page }) => {
  await unlockedCertificate(page);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Télécharger l'image" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(
    /^certificat-frappe-FRP-\w{4}-\w{4}\.png$/,
  );
  const png = await readFile(await file.path());
  // Signature PNG, puis largeur et hauteur (en-tête IHDR).
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect(png.readUInt32BE(16)).toBe(2400);
  expect(png.readUInt32BE(20)).toBe(1697);
});

test("le certificat se partage en image là où c'est possible", async ({
  page,
}) => {
  // Feuille de partage simulée : Chromium de test n'en a pas.
  await page.addInitScript(() => {
    const shared: { name: string; type: string; text: string }[] = [];
    Object.assign(window, { shared });
    Object.assign(navigator, {
      canShare: () => true,
      share: ({ files, text }: { files: File[]; text: string }) => {
        const [file] = files;
        shared.push({ name: file?.name ?? "", type: file?.type ?? "", text });
        return Promise.resolve();
      },
    });
  });
  await unlockedCertificate(page);
  await page.getByRole("button", { name: "Partager mon certificat" }).click();
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { shared: unknown[] }).shared),
    )
    .toEqual([
      {
        name: expect.stringMatching(/^certificat-frappe-FRP-/) as unknown,
        type: "image/png",
        text: expect.stringContaining("mots par minute") as unknown,
      },
    ]);
});
