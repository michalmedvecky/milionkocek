import { test, expect, type Page } from "@playwright/test";
async function start(page: Page, id: number, players = 1) {
  await page.goto("/");
  await page
    .locator(".game")
    .nth(id - 1)
    .tap();
  if (players > 1)
    await page.getByRole("combobox", { name: "Hráči", exact: true }).selectOption({ label: String(players) });
  await page.getByRole("button", { name: "Hrát", exact: true }).tap();
  await page.locator(".countdown").waitFor({ state: "hidden" });
}
test("golf lets a thumb aim, fine-tune, cancel and hit once", async ({ page }) => {
  await start(page, 29);
  const fairway = page.locator(".golf");
  const box = await fairway.boundingBox();
  if (!box) throw Error("missing fairway");
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 55, y + 90);
  await expect(fairway.locator("polyline").first()).toBeVisible();
  await page.mouse.move(x, y);
  await page.mouse.up();
  const hit = page.getByText("Odpal", { exact: true });
  await expect(hit).toBeDisabled();
  await page.touchscreen.tap(x + 40, y - 80);
  const line = fairway.locator("polyline").first();
  const initial = await line.getAttribute("points");
  await page.getByLabel("Mířit doleva").tap();
  expect(await line.getAttribute("points")).not.toEqual(initial);
  await page.getByLabel("Přidat sílu").tap();
  await expect(page.getByText("Síla 60 %")).toBeVisible();
  await expect(page.locator(".playfield p")).toContainText("0/8");
  await hit.tap();
  await expect(page.locator(".playfield p")).toContainText("1/8");
  await expect(hit).toBeDisabled();
  await expect(line).toHaveCount(0);
});
