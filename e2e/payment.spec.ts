import type { Page } from "@playwright/test";
import {
  expect,
  open,
  passCertificateTest,
  signIn,
  SUPABASE,
  test,
} from "./fixtures";

const PRICES: Record<string, Record<string, number>> = {
  XOF: { monthly: 2000, yearly: 15000, certificate: 1500 },
  GNF: { monthly: 30000, yearly: 225000, certificate: 22000 },
};

interface CreateBody {
  p_offer: string;
  p_currency: string;
  p_country: string;
  p_certificate: { code: string } | null;
}

/**
 * Serveur de paiement simulé, en mode test (ou `off`). Un paiement réussi
 * donne Pro ou débloque le certificat, comme `complete_payment`.
 */
async function mockPayments(page: Page, mode: "off" | "test" = "test") {
  const created: CreateBody[] = [];
  const unlocked: { code: string }[] = [];
  let access: { pro_until: string; plan: string } | null = null;
  await page.route(`${SUPABASE}/rest/v1/pro_access**`, (route) =>
    route.fulfill({ json: access ? [access] : [] }),
  );
  await page.route(`${SUPABASE}/rest/v1/certificates**`, (route) =>
    route.fulfill({ json: unlocked }),
  );
  await page.route(`${SUPABASE}/rest/v1/rpc/payment_config`, (route) =>
    route.fulfill({ json: { mode, tester: true } }),
  );
  await page.route(`${SUPABASE}/rest/v1/rpc/create_payment`, (route) => {
    const body = route.request().postDataJSON() as CreateBody;
    created.push(body);
    return route.fulfill({
      json: {
        status: "created",
        id: `p${String(created.length)}`,
        offer: body.p_offer,
        currency: body.p_currency,
        amount: PRICES[body.p_currency]?.[body.p_offer] ?? 0,
        provider: "test",
      },
    });
  });
  await page.route(`${SUPABASE}/rest/v1/rpc/simulate_payment`, (route) => {
    const { p_id, p_success } = route.request().postDataJSON() as {
      p_id: string;
      p_success: boolean;
    };
    const payment = created[Number(p_id.slice(1)) - 1];
    if (!p_success || !payment) return route.fulfill({ json: "failed" });
    if (payment.p_certificate) {
      unlocked.push({ code: payment.p_certificate.code });
    } else {
      access = {
        pro_until: "2027-01-10T00:00:00+00:00",
        plan: payment.p_offer,
      };
    }
    return route.fulfill({ json: "paid" });
  });
  return created;
}

test("Pro : paiement simulé en francs guinéens", async ({ page }) => {
  await signIn(page);
  const created = await mockPayments(page);
  await open(page, "#/pro");
  await page.getByLabel("Prix pour").selectOption("GN");
  await expect(page.getByRole("region", { name: "Pro mensuel" })).toContainText(
    "30 000 GNF",
  );

  await page.getByRole("button", { name: "Choisir (Pro mensuel)" }).click();
  const pay = page.getByRole("button", { name: /^Payer 30.000 GNF$/ });
  // Accord exprès aux conditions de vente avant de payer.
  await expect(pay).toBeDisabled();
  await page.getByLabel(/J'accepte les conditions de vente/).check();
  await pay.click();
  await expect(page.getByText("Mode test :")).toBeVisible();
  await page
    .getByRole("button", { name: "Simuler un paiement réussi" })
    .click();
  await expect(
    page.getByText("Paiement reçu : bienvenue dans frappe Pro !"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(
    page.getByText("Pro mensuel actif jusqu'au 10 janvier 2027"),
  ).toBeVisible();
  // Déjà Pro mensuel : pas de second achat, mais l'annuel reste possible.
  const monthly = page.getByRole("region", { name: "Pro mensuel" });
  await expect(monthly.getByText("Ton offre")).toBeVisible();
  await expect(monthly.getByRole("button")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Passer à l'annuel (Pro annuel)" }),
  ).toBeVisible();
  // Couronne Pro sur le compte.
  await expect(
    page.getByRole("button", { name: "Compte de Awa (Pro)" }).first(),
  ).toBeAttached();
  // L'app n'envoie jamais de montant : le serveur le fixe.
  expect(created).toEqual([
    {
      p_offer: "monthly",
      p_currency: "GNF",
      p_country: "GN",
      p_certificate: null,
    },
  ]);
});

test("Pro : un paiement échoué ne donne rien", async ({ page }) => {
  await signIn(page);
  await mockPayments(page);
  await open(page, "#/pro");
  await page.getByLabel("Prix pour").selectOption("SN");
  await page.getByRole("button", { name: "Choisir (Pro annuel)" }).click();
  await page.getByLabel(/J'accepte les conditions de vente/).check();
  await page.getByRole("button", { name: /^Payer 15.000 FCFA$/ }).click();
  await page.getByRole("button", { name: "Simuler un échec" }).click();
  await expect(
    page.getByText(
      "Le paiement n'a pas abouti. Aucun montant n'a été prélevé.",
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "Fermer" }).click();
  await expect(page.getByText(/actif jusqu'au/)).toHaveCount(0);
});

test("Pro : paiement fermé, offres « bientôt »", async ({ page }) => {
  await signIn(page);
  await mockPayments(page, "off");
  await open(page, "#/pro");
  // Deux offres Pro et deux offres Classe.
  await expect(page.getByRole("button", { name: "Bientôt" })).toHaveCount(4);
  await expect(page.getByRole("button", { name: /^Choisir/ })).toHaveCount(0);
});

test("certificat : paiement simulé puis téléchargement", async ({ page }) => {
  await signIn(page);
  const created = await mockPayments(page);
  await page.addInitScript(() => {
    localStorage.setItem("frappe.pay-country", "SN");
  });
  await passCertificateTest(page, { signedIn: true });
  await page.getByRole("button", { name: /^Payer 1.500 FCFA$/ }).click();
  await page.getByLabel(/J'accepte les conditions de vente/).check();
  await page.getByRole("button", { name: /^Payer 1.500 FCFA$/ }).click();
  await page
    .getByRole("button", { name: "Simuler un paiement réussi" })
    .click();
  await expect(
    page.getByText("Paiement reçu : ton certificat est débloqué."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(
    page.getByRole("button", { name: "Télécharger l'image" }),
  ).toBeVisible();
  expect(created[0]?.p_certificate?.code).toMatch(/^FRP-\w{4}-\w{4}$/);
});
