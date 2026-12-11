import { expect, test } from "./fixtures";

test.use({ welcomed: false, handsDone: false });

test("la page de présentation mène à l'app", async ({ page }) => {
  await page.goto("/decouvrir/");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: /Apprends à taper au clavier/,
    }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: /Clac/ })).toBeVisible();

  // Les questions fréquentes s'ouvrent.
  await page.getByText("frappe est-il vraiment gratuit ?").click();
  await expect(page.getByText(/Les leçons, l'entraînement/)).toBeVisible();

  await page
    .getByRole("link", { name: "Commencer gratuitement" })
    .first()
    .click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText("Salut, moi c'est Clac")).toBeVisible();
});

test("l'accueil de l'app renvoie vers la présentation", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "En savoir plus sur frappe" }).click();
  await expect(page).toHaveURL(/\/decouvrir\/$/);
});

test("les pages publiques sont prêtes pour les moteurs et le partage", async ({
  page,
  request,
}) => {
  for (const path of ["/", "/decouvrir/"]) {
    await page.goto(path);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      new RegExp(`${path.replace(/\//g, "\\/")}$`),
    );
    const image = await page
      .locator('meta[property="og:image"]')
      .getAttribute("content");
    expect(image).toMatch(/^https:\/\/.+\/og-image\.png$/);
    const ldJson = await page
      .locator('script[type="application/ld+json"]')
      .textContent();
    expect(() => JSON.parse(ldJson ?? "") as unknown).not.toThrow();
  }

  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toContain("Sitemap: ");
  const sitemap = await request.get("/sitemap.xml");
  expect(await sitemap.text()).toContain("/decouvrir/</loc>");
  const og = await request.get("/og-image.png");
  expect(og.headers()["content-type"]).toBe("image/png");
});
