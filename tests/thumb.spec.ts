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

test("race lets one thumb slide through brake to the opposite steering button", async ({ page }) => {
  await start(page, 25);
  const control = (name: string) => page.locator(`[data-control="${name}"]`);
  async function point(name: string) {
    const b = await control(name).boundingBox();
    if (!b) throw Error(`missing ${name}`);
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  }
  await point("r");
  await page.mouse.down();
  for (const name of ["r", "brake", "l"]) {
    await point(name);
    await expect(control(name)).toHaveAttribute("data-held", "true");
    await expect(page.locator(".steering [data-held=true]")).toHaveCount(1);
  }
  await page.mouse.up();
  await expect(page.locator(".steering [data-held=true]")).toHaveCount(0);
  await page.keyboard.down("Space");
  await expect(control("brake")).toHaveAttribute("data-held", "true");
  await page.keyboard.up("Space");
  await expect(control("brake")).toHaveAttribute("data-held", "false");
});

test("obstacle controls distinguish a drag, a tap and each player's own jump button", async ({ page }) => {
  await start(page, 30, 2);
  const zone = page.locator(".pads button").first();
  const jumps = page.locator(".jumpRow button");
  await expect(jumps).toHaveCount(2);
  const b = await zone.boundingBox();
  if (!b) throw Error("missing joystick");
  const x = b.x + b.width / 2,
    y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 18, y);
  await expect(zone).toHaveAttribute("data-drag", "true");
  await page.mouse.up();
  await expect(zone).not.toHaveAttribute("data-drag", "true");
  await page.evaluate(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
  await expect(page.locator("[data-airborne=true]")).toHaveCount(0);
  await zone.tap();
  await expect(jumps.first()).toHaveAttribute("data-jumping", "true");
  await expect(jumps.last()).toHaveAttribute("data-jumping", "false");
  await jumps.last().tap();
  await expect(jumps.last()).toHaveAttribute("data-jumping", "true");
});
test("ice sumo ignores taps, lets you cancel and spends a dash on a flick", async ({ page }) => {
  await start(page, 24, 2);
  const zone = page.locator(".pads button").first();
  const b = await zone.boundingBox();
  if (!b) throw Error("missing joystick");
  const x = b.x + b.width / 2,
    y = b.y + b.height / 2;
  await zone.tap();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 17, y);
  await page.mouse.move(x, y);
  await page.mouse.up();
  await expect(page.locator(".arena circle[stroke-dasharray]")).toHaveCount(0);
  await page.mouse.down();
  await page.mouse.move(x + 20, y);
  await page.mouse.up();
  await expect(page.locator(".arena circle[stroke-dasharray]")).toHaveCount(1);
});
test("a first solo round waits for taps on the wheel and teaches the second jump", async ({ page }) => {
  await start(page, 30);
  const cue = page.locator(".ringCue");
  await expect(cue).toHaveAttribute("data-cue", "bar");
  await page.waitForTimeout(2000);
  await expect(page.getByText("0 / 60 s", { exact: true })).toBeVisible();
  await page.locator(".tankmap").tap();
  await expect(cue).toHaveAttribute("data-cue", "air");
  await expect(cue).toHaveAttribute("data-cue", "floor");
  await page.waitForTimeout(1600);
  await expect(cue).toHaveAttribute("data-cue", "floor");
  await page.getByRole("button", { name: "Skok", exact: true }).tap();
  await expect(cue).toHaveAttribute("data-cue", "air");
  await expect(page.getByText("3 / 60 s", { exact: true })).toBeVisible();
});
test("planting hints guide the first wave and allow a mis-tap to be undone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await start(page, 56);
  const spots = page.locator(".plantHere");
  const status = page.locator(".orchardStatus");
  await expect(spots).toHaveCount(2);
  const wrong = page.locator(".orchard button").first();
  await wrong.tap();
  await page.getByRole("button", { name: "Lopatka" }).tap();
  await wrong.tap();
  await expect(status).toContainText("100 kapek");
  await spots.first().tap();
  await expect(spots).toHaveCount(1);
  await spots.first().tap();
  await expect(page.locator(".orchardGuide")).toContainText("Spusť vlnu");
  await page.getByRole("button", { name: "Spustit vlnu" }).tap();
  await expect(page.locator(".orchardGuide")).toContainText("Střelci pálí sami");
  await expect(status).toContainText("Vlna 2/3", { timeout: 12000 });
  await expect(status).toContainText("3 ♥");
  await expect(spots).toHaveCount(3);
});
