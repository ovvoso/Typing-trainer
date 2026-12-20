import { expect, open, signIn, SUPABASE, test, USER } from "./fixtures";

const GROUP = "44444444-4444-4444-8444-444444444444";

const me = {
  user_id: USER.id,
  group_id: GROUP,
  week: "2026-12-14",
  division: 3,
  xp: 0,
  name: "Awa",
  avatar_url: null,
  previous_division: 3,
  previous_rank: 2,
  previous_size: 18,
};

test("la vitrine montre les coupes gagnées en ligue", async ({ page }) => {
  await signIn(page);
  await page.route(`${SUPABASE}/rest/v1/rpc/league_sync`, (route) =>
    route.fulfill({ json: me }),
  );
  await page.route(`${SUPABASE}/rest/v1/league_members**`, (route) =>
    route.fulfill({ json: [me] }),
  );
  await page.route(`${SUPABASE}/rest/v1/rpc/league_results`, (route) =>
    route.fulfill({
      json: [
        { week: "2026-12-07", division: 3, rank: 2, size: 18, xp: 640 },
        { week: "2026-11-30", division: 2, rank: 1, size: 20, xp: 820 },
        { week: "2026-11-23", division: 2, rank: 1, size: 12, xp: 510 },
      ],
    }),
  );
  await open(page, "#/ligues");

  const showcase = page.getByRole("region", { name: "Ma vitrine de trophées" });
  await expect(showcase).toBeVisible();
  // 3 podiums et 3 montées.
  await expect(showcase.getByText("6 trophées")).toBeVisible();
  await expect(
    showcase.getByRole("listitem", { name: "1re place, ligue Or" }),
  ).toContainText("×2");
  await expect(
    showcase.getByRole("listitem", { name: /^Fusée/ }),
  ).toBeVisible();
});

test("la vitrine reste discrète sans le script serveur", async ({ page }) => {
  await signIn(page);
  await page.route(`${SUPABASE}/rest/v1/rpc/league_sync`, (route) =>
    route.fulfill({ json: me }),
  );
  await page.route(`${SUPABASE}/rest/v1/league_members**`, (route) =>
    route.fulfill({ json: [me] }),
  );
  await open(page, "#/ligues");
  await expect(
    page.getByText("La vitrine arrive bientôt sur le serveur."),
  ).toBeVisible();
});
