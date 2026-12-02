import { readFile } from "node:fs/promises";
import { expect, passCertificateTest, test } from "./fixtures";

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
});

test("le certificat se télécharge en image", async ({ page }) => {
  await passCertificateTest(page);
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
  await passCertificateTest(page);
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
