import { expect, open, test } from "./fixtures";

test("l'anglais se choisit dans Réglages et reste choisi", async ({
  page,
}, info) => {
  await open(page, "#/reglages");
  await page.getByRole("radio", { name: "English" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Settings" }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const nav = page.getByRole("navigation", { name: "Sections" });
  if (info.project.name === "mobile") {
    await expect(nav.getByRole("link", { name: "Lessons" })).toBeVisible();
    await expect(
      nav.getByRole("button", { name: "More", exact: true }),
    ).toBeVisible();
  } else {
    await expect(nav.getByRole("link", { name: "Leagues" })).toBeVisible();
  }

  await page.reload();
  await expect(
    page.getByRole("heading", { level: 1, name: "Settings" }),
  ).toBeVisible();
  await page.getByRole("radio", { name: "Français" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Réglages" }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
});

test.describe("première visite", () => {
  test.use({ welcomed: false, handsDone: false });

  test("l'accueil passe en anglais", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("radio", { name: "English" }).click();
    await expect(
      page.getByText("Learn to type fast without looking at the keyboard."),
    ).toBeVisible();
    await page.getByRole("button", { name: "Get started" }).click();
    await expect(
      page.getByRole("heading", { name: "Hands that look like yours" }),
    ).toBeVisible();
    await expect(page.getByRole("radio", { name: "A woman" })).toBeVisible();
  });
});
