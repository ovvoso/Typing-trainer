import { expect, open, test } from "./fixtures";

test("la garde-robe habille Clac et propose les accessoires Pro à l'essai", async ({
  page,
}) => {
  await open(page, "#/badges");
  await page.getByRole("link", { name: /La garde-robe de Clac/ }).click();
  await expect(
    page.getByRole("heading", { name: "La garde-robe de Clac" }),
  ).toBeVisible();

  // Niveau 1 : le chapeau de fête (niveau 2) s'essaie seulement.
  await page.getByRole("button", { name: /Chapeau de fête/ }).click();
  await expect(page.getByText("Chapeau de fête : essayage")).toBeVisible();
  await expect(page.getByText(/Disponible au niveau 2/)).toBeVisible();

  await page.getByRole("button", { name: /Couronne/ }).click();
  await expect(
    page.getByText("Avec frappe Pro, Clac garde cet accessoire."),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Découvrir frappe Pro" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("frappe.clac-head")),
  ).toBeNull();
});

test("pendant Noël, Clac récupère ses accessoires de fête pour toujours", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date(2026, 11, 20, 12));
  await open(page, "#/clac");
  await expect(page.getByText("C'est la fête : Noël !")).toBeVisible();

  await page.getByRole("button", { name: "Fêtes" }).click();
  await expect(page.getByRole("button", { name: /Kufi brodé/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Couronne/ })).toHaveCount(0);

  await page.getByRole("button", { name: /Bonnet de Noël/ }).click();
  await expect(page.getByText("Bonnet de Noël récupéré !")).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("frappe.clac-head")),
  ).toBe("santa");

  // Hors saison : le kufi du Ramadan s'essaie seulement.
  await page.getByRole("button", { name: /Kufi brodé/ }).click();
  await expect(page.getByText(/il revient pendant le Ramadan/)).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("frappe.clac-head")),
  ).toBe("santa");
});
