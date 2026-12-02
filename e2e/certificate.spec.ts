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
