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
