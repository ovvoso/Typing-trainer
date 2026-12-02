import { expect, open, test } from "./fixtures";

test("l'app fonctionne sans connexion", async ({ page, context }, info) => {
  test.skip(info.project.name !== "ordinateur", "Un seul appareil suffit.");
  await open(page, "#/lecons");
  // Attend que le service worker ait tout mis en cache et contrôle la page.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null),
    )
    .toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole("button", { name: /à faire maintenant$/ }),
  ).toBeVisible();
  await open(page, "#/entrainement");
  await expect(page.getByTestId("typing-text")).toBeVisible();
});
