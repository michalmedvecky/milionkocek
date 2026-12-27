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

test("top view finds the right material and layer and undo restores the template", async ({ page }) => {
  await play(page, 44);
  const find = page.getByRole("button", { name: /Najít kostku/ });
  await find.tap();
  await expect(page.getByLabel("Půdorys")).toHaveAttribute("aria-pressed", "true");
  await page.locator(".cubes [data-next=true]").tap();
  await expect(find).toContainText("1/");
  await page.getByLabel("Zpět", { exact: true }).tap();
  await expect(find).toContainText("0/");
  for (let i = 0; i < 18; i++) {
    if (i === 12) await find.tap();
    await page.locator(".cubes [data-next=true]").tap();
  }
  await expect(find).toContainText("18/18");
  await expect(find).toBeDisabled();
  await page.getByText("Uložit stavbu").tap();
  await expect(page.locator("dialog")).toBeVisible();
});
test("cloud accepts drag and a full wash circle", async ({ page }) => {
  await play(page, 45);
  await aim(page, ".choices button", 1);
  await page.mouse.down();
  await aim(page, ".cloud");
  await page.mouse.up();
  await expect(page.getByLabel("Nakrmit")).toHaveAttribute("aria-pressed", "true");
  const r = await page.locator(".cloud svg").first().boundingBox();
  if (!r) throw Error("cloud");
  for (let i = 0; i <= 16; i++) {
    await page.mouse.move(
      r.x + r.width / 2 + 45 * Math.cos((Math.PI * i) / 8),
      r.y + r.height / 2 + 45 * Math.sin((Math.PI * i) / 8),
    );
    if (!i) await page.mouse.down();
  }
  await page.mouse.up();
  await expect(page.getByLabel("Vykoupat")).toHaveAttribute("aria-pressed", "true");
});

test("wall stroke is a single undoable edit", async ({ page }) => {
  await play(page, 57);
  const blocks = page.locator('.draft button[aria-label*="Stěna"]');
  await aim(page, ".draft button", 1);
  await page.mouse.down();
  await aim(page, ".draft button", 5);
  await page.mouse.up();
  await expect(blocks).toHaveCount(5);
  page.once("dialog", (d) => d.accept());
  await page.locator(".playfield select").selectOption("8");
  await expect(page.locator(".draft button")).toHaveCount(64);
  await page.getByLabel("Vrátit úpravu").tap();
  await expect(blocks).toHaveCount(5);
  await page.getByLabel("Vrátit úpravu").tap();
  await expect(blocks).toHaveCount(0);
});
test("deployment can be cancelled outside the lane", async ({ page }) => {
  await play(page, 52);
  const r = await page.locator(".tankmap").boundingBox();
  if (!r) throw Error("Forts");
  await page.mouse.move(r.x + r.width * 0.27, r.y + r.height * 0.82);
  await page.mouse.down();
  await aim(page, ".tankmap");
  await page.mouse.up();
  await expect(page.locator(".tankmap image")).toHaveCount(6);
});
