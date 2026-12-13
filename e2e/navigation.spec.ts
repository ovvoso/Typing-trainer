import { expect, open, test } from "./fixtures";

test("chaque section s'ouvre depuis la navigation", async ({ page }) => {
  await open(page, "#/lecons");
  const nav = page.getByRole("navigation", { name: "Sections" });

  for (const [link, heading] of [
    ["Ligues", "Ligues"],
    ["Badges", "Badges"],
    ["Réglages", "Réglages"],
    ["Statistiques", "Statistiques"],
    ["Parcours métiers", "Parcours métiers"],
  ] as const) {
    const direct = nav.getByRole("link", { name: link });
    if ((await direct.count()) === 0) {
      // Rangée dans le menu « Plus ».
      await nav.getByRole("button", { name: "Plus", exact: true }).click();
      await nav.getByRole("link", { name: link }).click();
    } else {
      await direct.click();
    }
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
  }
});

test("le menu reste court et met en avant la page parente", async ({
  page,
}, info) => {
  await open(page, "#/lecons");
  const nav = page.getByRole("navigation", { name: "Sections" });
  // 6 pages visibles sur ordinateur, 4 onglets sur mobile, plus « Plus ».
  await expect(nav.getByRole("link")).toHaveCount(
    info.project.name === "mobile" ? 4 : 6,
  );
  await expect(nav.getByRole("link", { name: "Révision" })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: "Profil" })).toHaveCount(0);

  // La révision s'ouvre depuis les statistiques, qui restent en avant.
  await open(page, "#/revision");
  if (info.project.name === "mobile") {
    await expect(
      nav.getByRole("button", { name: "Plus", exact: true }),
    ).toHaveClass(/text-accent-ink/);
  } else {
    await expect(
      nav.getByRole("link", { name: "Statistiques" }),
    ).toHaveAttribute("aria-current", "page");
  }
});
