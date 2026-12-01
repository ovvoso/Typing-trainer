import { expect, open, test } from "./fixtures";

test("chaque section s'ouvre depuis la navigation", async ({ page }, info) => {
  await open(page, "#/lecons");
  const nav = page.getByRole("navigation", { name: "Sections" });
  const mobile = info.project.name === "mobile";

  for (const [link, heading] of [
    ["Ligues", "Ligues"],
    ["Badges", "Badges"],
    ["Réglages", "Réglages"],
    ["Statistiques", "Statistiques"],
  ] as const) {
    const direct = nav.getByRole("link", { name: link });
    if (mobile && (await direct.count()) === 0) {
      await nav.getByRole("button", { name: "Plus", exact: true }).click();
      await page.getByRole("link", { name: link }).click();
    } else {
      await direct.click();
    }
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
  }
});
