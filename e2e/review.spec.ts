import type { Page } from "@playwright/test";
import {
  expect,
  open,
  signIn,
  SUPABASE,
  test,
  typeShownText,
} from "./fixtures";

/** Mots ratés enregistrés sur cet appareil (comme après quelques parties). */
async function seedMissedWords(page: Page, words: readonly string[]) {
  const now = Date.now();
  const envelope = {
    version: 1,
    data: {
      devices: {
        test: {
          since: 0,
          updatedAt: now,
          words: Object.fromEntries(
            words.map((word, i) => [word, { misses: 2, last: now - i }]),
          ),
        },
      },
      mastered: {},
      clearedAt: 0,
    },
  };
  await page.addInitScript((value) => {
    localStorage.setItem("frappe.missed-words", value);
  }, JSON.stringify(envelope));
}

test("sans Pro : les mots ratés invitent à la révision ciblée", async ({
  page,
}) => {
  await seedMissedWords(page, ["clavier", "écrire"]);
  await open(page, "#/revision");
  await expect(page.getByText("2 mots ratés à retravailler")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /2 mots ratés/ }),
  ).toHaveAttribute("href", "#/pro");
});

test("Pro : la révision ciblée reprend les mots ratés", async ({ page }) => {
  await signIn(page);
  await page.route(`${SUPABASE}/rest/v1/pro_access**`, (route) =>
    route.fulfill({
      json: [{ pro_until: "2030-01-01T00:00:00+00:00", plan: "yearly" }],
    }),
  );
  await page.route(`${SUPABASE}/rest/v1/certificates**`, (route) =>
    route.fulfill({ json: [] }),
  );
  await seedMissedWords(page, ["clavier", "frappe"]);
  await open(page, "#/lecons");
  await expect(
    page.getByRole("heading", { name: "Révision ciblée" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Réviser" }).click();

  await expect(page.getByText("Révision ciblée : 2 mots ratés")).toBeVisible();
  const text = (await page.getByTestId("typing-text").textContent()) ?? "";
  expect(text.split(" ").sort()).toEqual([
    "clavier",
    "clavier",
    "frappe",
    "frappe",
  ]);
  await typeShownText(page);
  await expect(
    page.getByRole("heading", { name: "Mots maîtrisés !" }),
  ).toBeVisible();
  await expect(
    page.getByText("Réussis : ils sortent de ta liste"),
  ).toBeVisible();
  // Les deux mots sont sortis de la liste.
  await page.getByRole("button", { name: "Encore une fois" }).click();
  await expect(page.getByText("Rien à réviser")).toBeVisible();
});
