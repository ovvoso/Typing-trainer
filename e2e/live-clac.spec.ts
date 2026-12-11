import { expect, open, pressChar, test } from "./fixtures";

test("Clac réagit pendant une leçon et peut être masqué", async ({ page }) => {
  await open(page, "#/lecons");
  await page
    .getByRole("button", { name: /^Leçon 2 sur \d+ : Index : f et j/ })
    .click();
  await page.getByRole("button", { name: "Commencer", exact: true }).click();
  await page.getByRole("button", { name: "C'est parti" }).click();

  await expect(page.getByText("et c'est parti !")).toBeVisible();
  const text = (await page.getByTestId("typing-text").textContent()) ?? "";
  for (const char of text.slice(0, 10)) await pressChar(page, char);
  await expect(page.getByText(/10 (sans faute|d'affilée)/)).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("clac.png") });

  await page.getByRole("button", { name: "Masquer Clac" }).click();
  await expect(page.getByText(/10 (sans faute|d'affilée)/)).toBeHidden();
  await page.getByRole("button", { name: "Afficher Clac" }).click();
  await expect(
    page.getByRole("button", { name: "Masquer Clac" }),
  ).toBeVisible();
});
