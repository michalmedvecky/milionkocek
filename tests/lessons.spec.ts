import { test, expect } from "@playwright/test";

test("all 58 offline gesture lessons can be stepped through with motion reduced", async ({
  page,
  context,
}) => {
  test.setTimeout(80000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByText("Připraveno offline").waitFor();
  await context.setOffline(true);
  await page.reload();
  const cards = page.locator(".game");
  for (let i = 0; i < 58; i++) {
    const id = `G${String(i + 1).padStart(2, "0")}`;
    await cards.nth(i).evaluate((b: HTMLButtonElement) => b.click());
    const lesson = page.locator(`[data-lesson="${id}"]`);
    await expect(lesson).toContainText("1/3");
    await expect(lesson.locator("svg[viewBox='0 0 288 94']")).toBeVisible();
    await expect(lesson.getByLabel("Přehrát znovu")).toHaveCount(0);
    for (const n of [2, 3, 1]) {
      await lesson.locator(".lesson-tools button").evaluate((b: HTMLButtonElement) => b.click());
      await expect(lesson).toContainText(`${n}/3`);
    }
    expect(await page.locator("dialog").evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(2);
    await page.keyboard.press("Escape");
  }
  expect(errors).toEqual([]);
});

test("replay, rewind winning moves and alternate the opener in both board games", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/");
  for (const id of [26, 27]) {
    await page
      .locator(".game")
      .nth(id - 1)
      .tap();
    const dialog = page.locator("dialog");
    await dialog.getByLabel("Přehrát znovu").tap();
    await expect(dialog.locator(".lesson")).toContainText("1/3");
    await dialog.getByLabel("Hráči").selectOption({ label: "2" });
    await dialog.getByRole("button", { name: "Hrát", exact: true }).tap();
    const board = page.locator(".lineWrap .board");
    const path = id === 26 ? [0, 10, 11, 20, 22, 30, 33, 40, 44] : [0, 1, 0, 1, 0, 1, 0];
    for (const i of path) {
      await board.locator("button").nth(i).tap();
      await page.getByText("Potvrdit tah").tap();
    }
    await expect(dialog.locator("[data-win=true]")).toHaveCount(id === 26 ? 5 : 4);
    await expect(dialog.locator(".reviewBoard .imprint")).toHaveCount(path.length);
    await dialog.getByLabel("Předchozí tah").tap();
    await expect(dialog.locator("[data-win=true]")).toHaveCount(0);
    await expect(dialog.locator(".reviewBoard .imprint")).toHaveCount(path.length - 1);
    await dialog.getByLabel("Další tah").tap();
    await expect(dialog.locator(".reviewBoard line")).toHaveCount(1);
    await dialog.getByText("Odveta").tap();
    await expect(page.locator(".lineTurn")).toContainText("Hráč 2");
    await page.getByLabel("Pauza").tap();
    await dialog.getByText("Jak hrát").tap();
    await expect(dialog.locator(".lesson")).toBeVisible();
    await dialog.getByText("Pauza").tap();
    await dialog.getByRole("button", { name: "Domů", exact: true }).tap();
  }
});
test("fleet view keeps the aim but prevents firing on your own ships", async ({ page }) => {
  await page.goto("/");
  await page.locator(".game").nth(27).tap();
  await page.getByRole("button", { name: "Hrát", exact: true }).tap();
  await page.getByText("Rozmístit", { exact: true }).tap();
  await page.getByText("Potvrdit flotilu").tap();
  await page.locator(".sea button").first().tap();
  await page.getByText("Moje lodě").tap();
  await expect(page.locator(".sea .imprint")).toHaveCount(12);
  await expect(page.getByText("Vystřelit", { exact: true })).toBeDisabled();
  await page.getByText("Zpět k cíli").tap();
  await expect(page.locator(".sea .crosshair")).toHaveCount(1);
  await page.getByText("Vystřelit", { exact: true }).tap();
  await expect(page.locator(".sea button").first()).toHaveAttribute("aria-label", /Voda|Zásah/);
});
