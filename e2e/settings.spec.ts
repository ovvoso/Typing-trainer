import { expect, open, test } from "./fixtures";

test("la disposition du clavier choisie est gardée", async ({ page }) => {
  await open(page, "#/reglages");
  const qwerty = page.getByRole("radio", { name: "QWERTY" });
  await qwerty.click();
  await expect(qwerty).toHaveAttribute("aria-checked", "true");
  await page.reload();
  await expect(page.getByRole("radio", { name: "QWERTY" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
});

test.describe("rappel quotidien", () => {
  test.use({ permissions: ["notifications"] });

  test("s'active et garde l'heure choisie", async ({ page }) => {
    await open(page, "#/reglages");
    const reminder = page.getByRole("switch", { name: "Rappel quotidien" });
    await reminder.click();
    await expect(reminder).toHaveAttribute("aria-checked", "true");
    await page.getByLabel("Heure").fill("07:30");
    await expect(page.getByText("Chaque jour à 7 h 30")).toBeVisible();

    await page.reload();
    await expect(
      page.getByRole("switch", { name: "Rappel quotidien" }),
    ).toHaveAttribute("aria-checked", "true");
    await expect(page.getByLabel("Heure")).toHaveValue("07:30");
  });
});
