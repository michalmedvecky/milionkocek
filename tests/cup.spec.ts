import { test, expect } from "@playwright/test";
for (const players of [2, 4])
  test(`family cup ${players} players`, async ({ page }) => {
    test.setTimeout(80000);
    await page.goto("/");
    await page.getByLabel("Kdo hraje?").click();
    await page.getByText("Vytvořit profil").click();
    await page.getByLabel("Rodinný turnaj").click();
    const dialog = page.locator("dialog");
    await dialog.getByRole("button", { name: String(players), exact: true }).click();
    const names =
      players === 2
        ? ["Piškvorky", "Čtyři v řadě", "Uhni překážce"]
        : ["Hadí louka", "Bleskový signál", "Uhni překážce"];
    for (const name of names) await dialog.getByLabel(name, { exact: true }).check();
    await dialog.getByText(/Připravit turnaj/).click();
    for (const [i, name] of names.entries()) {
      await dialog.getByRole("button", { name, exact: true }).click();
      await page.locator(".countdown").waitFor({ state: "hidden" });
      if (i !== 2 && players === 2) {
        const seq = i === 0 ? [0, 10, 1, 11, 2, 12, 3, 13, 4] : [0, 1, 0, 1, 0, 1, 0];
        for (const k of seq) {
          await page.locator(".board button").nth(k).click();
          await page.getByText("Potvrdit tah").click();
        }
      } else if (name === "Bleskový signál") {
        for (let k = 0; k < 5; k++) {
          await expect(page.getByText(new RegExp(`Kolo ${k + 1}/5`))).toBeVisible();
          for (const key of ["a", "f", "j", "l"]) await page.keyboard.press(key);
        }
      }
      await expect(dialog.getByRole("heading", { name: "Rodinný turnaj" })).toBeVisible({ timeout: 15000 });
    }
    await expect(dialog.getByText("Konečné pořadí")).toBeVisible();
    const scores = await dialog.locator("small").allTextContents();
    expect(scores.length).toBe(3);
    await page.reload();
    await page.getByLabel("Kdo hraje?").click();
    await page.getByText("Kočka 1", { exact: true }).click();
    await page.getByLabel("Rodinný turnaj").click();
    await expect(dialog.getByText("Konečné pořadí")).toBeVisible();
    expect(await dialog.locator("small").allTextContents()).toEqual(scores);
  });

test("short events rotate the first player, settle a tie and save the result offline", async ({
  page,
  context,
}) => {
  test.setTimeout(80000);
  await page.goto("/");
  await page.getByLabel("Kdo hraje?").tap();
  await page.getByText("Vytvořit profil").tap();
  await page.getByLabel("Rodinný turnaj").tap();
  const dialog = page.locator("dialog");
  const button = (name: string) => dialog.getByRole("button", { name, exact: true });
  await dialog.getByText("Krátké disciplíny").tap();
  for (const name of ["Piškvorky", "Čtyři v řadě", "Bleskový signál"])
    await dialog.getByLabel(name, { exact: true }).check();
  await dialog.getByText(/Připravit turnaj/).tap();
  await button("Piškvorky").tap();
  await expect(page.locator(".board button")).toHaveCount(9);
  for (const i of [0, 3, 1, 4, 2]) await page.locator(".board button").nth(i).tap();
  await expect(dialog.getByText("Začíná hráč 2.")).toBeVisible();
  await button("Čtyři v řadě").tap();
  await expect(page.locator(".lineTurn")).toContainText("Hráč 2");
  for (const i of [0, 1, 0, 1, 0, 1, 0]) {
    await page.locator(".board button").nth(i).tap();
    await page.getByText("Potvrdit tah").tap();
  }
  for (const name of ["Bleskový signál", "Reakční rozstřel"]) {
    await button(name).tap();
    await page.locator(".countdown").waitFor({ state: "hidden" });
    for (let i = 1; i <= 3; i++) {
      await expect(page.getByText(`Kolo ${i}/3`)).toBeVisible();
      const zones = page.locator(".reaction button");
      await zones.first().tap();
      if (name === "Reakční rozstřel" && i === 3)
        await expect(page.getByLabel("Teď")).toBeVisible({ timeout: 8000 });
      await zones.last().tap();
    }
    if (name === "Bleskový signál") await expect(dialog.getByText("Shoda na prvním místě")).toBeVisible();
  }
  const trophy = dialog.locator('[data-winner="true"]');
  await expect(trophy).toHaveCount(1);
  await expect(trophy).toContainText("Hráč 2");
  await expect(dialog.locator("small")).toHaveCount(3);
  await expect(page.locator("main")).toHaveAttribute("aria-busy", "false");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await page.reload();
  await page.getByLabel("Kdo hraje?").tap();
  await page.getByText("Kočka 1", { exact: true }).tap();
  await page.getByLabel("Rodinný turnaj").tap();
  await expect(trophy).toContainText("Hráč 2");
  await expect(dialog.getByText("Rozstřel · Hráč 1 (0) · Hráč 2 (1)")).toBeVisible();
  await button("Odveta").tap();
  await expect(dialog.getByText("Začíná hráč 2.")).toBeVisible();
  await expect(dialog.locator("small")).toHaveCount(0);
});

test("two teams can edit a two-game draw without duplicate lengths", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Rodinný turnaj").tap();
  const d = page.locator("dialog");
  await d.getByRole("button", { name: "4", exact: true }).tap();
  await d.getByText("Dva týmy po dvou").tap();
  await expect(d.getByText("2 hry", { exact: true })).toHaveCount(1);
  await d.getByText("Vylosovat").tap();
  const names = d.locator(".cupOrder li > span");
  const before = await names.allTextContents();
  await d
    .getByLabel(/Posunout níž/)
    .first()
    .tap();
  await expect(names.last()).toContainText(before[0].slice(3));
  await d
    .getByLabel(/Odebrat/)
    .first()
    .tap();
  await d.locator(".cupList input:not(:checked)").check();
  await d.getByText("Připravit turnaj").tap();
  await expect(d.locator(".cupSeats")).toContainText("● ◆ Tým 1");
  await expect(d.locator(".cupSeats")).toContainText("▲ ■ Tým 2");
});
