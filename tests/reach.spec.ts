import { test, expect, type Page } from "@playwright/test";
async function play(page: Page, id: number) {
  await page.goto("/");
  await page
    .locator(".game")
    .nth(id - 1)
    .tap();
  await page.getByRole("button", { name: "Hrát", exact: true }).tap();
  await page.locator(".countdown").waitFor({ state: "hidden" });
}
async function aim(page: Page, selector: string, i = 0) {
  const r = await page.locator(selector).nth(i).boundingBox();
  if (!r) throw Error(selector);
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
}
for (const id of [1, 34])
  test(`G${id} moves a selected piece before placing and lets go outside to cancel`, async ({ page }) => {
    await play(page, id);
    await page.locator(".pieces button").first().tap();
    await aim(page, ".soil button", 0);
    await page.mouse.down();
    await aim(page, ".soil button", 19);
    await expect(page.locator(".soil .ghost").first()).toBeVisible();
    await page.mouse.move(2, 2);
    await page.mouse.up();
    await expect(page.locator(".ghost")).toHaveCount(0);
    await expect(page.locator(".pieces button").first()).toBeEnabled();
    await page.locator(".soil button").first().tap();
    await expect(page.locator(".pieces button").first()).toBeDisabled();
  });
test("cards can be corrected before lifting the finger", async ({ page }) => {
  await play(page, 9);
  await aim(page, ".cards button", 0);
  await page.mouse.down();
  await aim(page, ".cards button", 2);
  await expect(page.locator("[data-card=true]")).toHaveCount(1);
  await page.mouse.up();
  await expect(page.locator(".cards button").nth(2).locator("svg")).toHaveCount(1);
  await expect(page.locator(".cards button").first().locator("svg")).toHaveCount(0);
});

for (const id of [26, 27]) {
  test(`G${id} clears the selected move before committing`, async ({ page }) => {
    await play(page, id);
    await page.locator(".lineWrap button").nth(2).tap();
    await expect(page.locator(".lineTurn")).toContainText(id === 26 ? "C1" : "Sloupec 3");
    await page.getByLabel("Zrušit výběr").tap();
    await expect(page.getByText("Potvrdit tah")).toBeDisabled();
    await expect(page.locator(".lineWrap [data-ghost=true]")).toHaveCount(0);
  });
}
