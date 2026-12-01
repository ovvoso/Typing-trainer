import { expect, open, test, typeShownText } from "./fixtures";

test("une partie de 10 mots affiche les résultats", async ({ page }) => {
  await open(page, "#/entrainement");
  await page.getByRole("radio", { name: "Mots" }).click();
  await page.getByRole("radio", { name: "10", exact: true }).click();
  // Attend le nouveau texte (10 mots) avant de taper.
  await expect
    .poll(
      async () =>
        (await page.getByTestId("typing-text").textContent())?.split(" ")
          .length,
    )
    .toBe(10);

  await typeShownText(page);

  await expect(
    page.getByText("mots par minute", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("100 %").first()).toBeVisible();
});
