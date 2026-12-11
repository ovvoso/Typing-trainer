import type { Page } from "@playwright/test";
import {
  expect,
  open,
  signIn,
  SUPABASE,
  test,
  typeShownText,
} from "./fixtures";

/** Journal du coach après quelques parties (confusion « e » / « r »). */
async function seedCoach(page: Page) {
  const now = Date.now();
  const sessions = Array.from({ length: 6 }, (_, i) => ({
    at: now - (6 - i) * 60_000,
    kind: "lesson",
    wpm: 20 + i,
    acc: 93,
    ms: 40_000,
    chars: 200,
    errors: 12,
    backspaces: 10,
    pauses: 1,
    first: 24,
    last: 21,
    steady: 70,
  }));
  const coach = {
    version: 1,
    data: {
      devices: {
        test: {
          since: 0,
          updatedAt: now,
          confusions: { er: 9, éè: 4 },
          timing: { e: { n: 40, ms: 9000 }, r: { n: 30, ms: 6000 } },
          classes: { lower: { attempts: 900, errors: 40, n: 800, ms: 180000 } },
          sessions,
        },
      },
      clearedAt: 0,
    },
  };
  const heatmap = {
    version: 2,
    data: {
      devices: {
        test: {
          since: 0,
          updatedAt: now,
          keys: Object.fromEntries(
            "azertyuiopqsdfghjklm"
              .split("")
              .map((k) => [k, { attempts: 60, errors: k === "e" ? 9 : 2 }]),
          ),
        },
      },
      clearedAt: 0,
    },
  };
  await page.addInitScript(
    ({ c, h }) => {
      localStorage.setItem("frappe.coach", c);
      localStorage.setItem("frappe.heatmap", h);
    },
    { c: JSON.stringify(coach), h: JSON.stringify(heatmap) },
  );
}

async function asPro(page: Page) {
  await signIn(page);
  await page.route(`${SUPABASE}/rest/v1/pro_access**`, (route) =>
    route.fulfill({
      json: [{ pro_until: "2030-01-01T00:00:00+00:00", plan: "yearly" }],
    }),
  );
  await page.route(`${SUPABASE}/rest/v1/certificates**`, (route) =>
    route.fulfill({ json: [] }),
  );
}

test("Clac donne un conseil après une partie", async ({ page }) => {
  await open(page, "#/lecons");
  await page
    .getByRole("button", { name: /^Leçon 1 sur \d+ : Index : f et j/ })
    .click();
  await page.getByRole("button", { name: "Commencer", exact: true }).click();
  await page.getByRole("button", { name: "C'est parti" }).click();
  await typeShownText(page);

  const tip = page.getByRole("complementary", { name: "Conseil du coach" });
  await expect(tip).toBeVisible();
  await expect(
    tip.getByRole("link", { name: "Voir mon bilan avec Clac" }),
  ).toHaveAttribute("href", "#/coach");
});

test("le coach attend quelques parties avant son premier bilan", async ({
  page,
}) => {
  await open(page, "#/coach");
  await expect(
    page.getByRole("heading", { name: "Ton premier bilan arrive" }),
  ).toBeVisible();
  await expect(page.getByText("Joue encore 3 parties")).toBeVisible();
});

test("sans Pro : le bilan express et l'invitation au coach complet", async ({
  page,
}) => {
  await seedCoach(page);
  await open(page, "#/coach");
  await expect(page.getByRole("img", { name: /Forme du jour/ })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Ton bilan express" }),
  ).toBeVisible();
  await expect(page.getByRole("meter")).toHaveCount(2);
  await expect(page.getByText(/autres aspects analysés/)).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Tes confusions" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Avec frappe Pro" }),
  ).toHaveAttribute("href", "#/pro");
});

test("Pro : le bilan complet et la séance du jour", async ({ page }) => {
  await asPro(page);
  await seedCoach(page);
  await open(page, "#/coach");
  await expect(
    page.getByRole("heading", { name: /\d+ aspects de ta frappe/ }),
  ).toBeVisible();
  expect(await page.getByRole("meter").count()).toBeGreaterThan(6);
  const confusions = page.getByRole("heading", { name: "Tes confusions" });
  await expect(confusions).toBeVisible();
  await expect(page.getByText(/^« r » est la voisine de « e »/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tes doigts" })).toBeVisible();

  await page.getByRole("link", { name: "C'est parti" }).click();
  await expect(
    page.getByRole("heading", { name: "Séance du jour" }),
  ).toBeVisible();
  const rounds = page.getByRole("listitem").filter({ hasText: /^Manche/ });
  const count = await rounds.count();
  expect(count).toBeGreaterThanOrEqual(2);
  await page.getByRole("button", { name: "C'est parti" }).click();

  for (let i = 0; i < count; i++) {
    await typeShownText(page);
    await expect(
      page.getByRole("heading", { name: /étoile gagnée|défi manqué/ }),
    ).toBeVisible();
    await page
      .getByRole("button", {
        name: i === count - 1 ? "Voir le bilan" : "Manche suivante",
      })
      .click();
  }
  await expect(
    page.getByRole("heading", { name: /Séance (parfaite|terminée)|Belle/ }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: /étoiles? sur/ })).toBeVisible();
  await page.getByRole("button", { name: "Retour au coach" }).click();
  await expect(page.getByRole("heading", { name: "Coach Clac" })).toBeVisible();
});
