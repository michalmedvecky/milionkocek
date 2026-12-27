import { test, expect, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
async function start(page: Page, id: number) {
  await page.goto("/");
  await page
    .locator(".game")
    .nth(id - 1)
    .tap();
  if (id === 41) await button(page, "12 × 12").tap();
  if (id === 49)
    await page.getByRole("combobox", { name: "Hráči", exact: true }).selectOption({ label: "2" });
  await button(page, "Hrát").tap();
}
async function result(page: Page) {
  await expect(button(page, "Domů")).toBeVisible();
}

test("color a whole small picture with continuous strokes", async ({ page }) => {
  test.setTimeout(60000);
  await start(page, 41);
  const canvas = page.locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  if (!box) throw Error("missing canvas");
  for (let c = 0; c < 9; c++) {
    if (await button(page, "Domů").isVisible()) break;
    const x = (i: number) => box.x + (box.width * (i + 0.5)) / 12,
      y = (i: number) => box.y + (box.height * (i + 0.5)) / 12;
    await page.mouse.move(x(0), y(0));
    await page.mouse.down();
    for (let row = 0; row < 12; row++) {
      await page.mouse.move(x(row % 2 ? 11 : 0), y(row));
      await page.mouse.move(x(row % 2 ? 0 : 11), y(row));
    }
    await page.mouse.up();
  }
  await result(page);
});

test("finish and save a stained glass window", async ({ page }) => {
  await start(page, 42);
  const parts = page.getByLabel("Vitráž", { exact: true }).locator("g[role=button]");
  await expect(parts).toHaveCount(32);
  for (let shade = 1; shade <= 7; shade++) {
    const labels = parts.locator("text").filter({ hasText: String(shade) });
    const count = await labels.count();
    if (!count) continue;
    await button(page, `Barva ${shade}`).tap();
    for (let n = count; n > 0; n--) {
      const box = await labels.first().boundingBox();
      if (!box) throw Error("missing pane");
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await expect(labels).toHaveCount(n - 1);
    }
  }
  await button(page, "Uložit dílo").tap();
  await result(page);
});

for (const id of [43, 45, 46, 48]) {
  test(`G${id} completes its creative session`, async ({ page }) => {
    await start(page, id);
    if (id === 43) {
      await page.locator(".palette button").first().tap();
      await page.getByLabel("Otočit", { exact: true }).tap();
      await button(page, "Uložit scénu").tap();
    }
    if (id === 45) {
      for (const name of ["Obléct", "Nakrmit", "Vykoupat", ...Array(5).fill("Chytit hvězdu")])
        await button(page, name).tap();
      await expect(page.locator(".playfield p").first()).toContainText("4/4");
      await button(page, "Uložit obláček").tap();
    }
    if (id === 46) {
      for (let i = 0; i < 5; i++) {
        await page.locator(".palette button").nth(i).tap();
        await page.locator(".toys").tap();
      }
      await button(page, "Dokončit").tap();
    }
    if (id === 48) {
      await page.getByLabel("Nástroj 2").tap();
      await page.getByLabel("Písek", { exact: true }).tap();
      await expect(page.getByLabel("Vrátit tah")).toBeEnabled();
      await button(page, "Uložit").tap();
    }
    await result(page);
  });
}

test("two players can deliver checkmate by tapping squares", async ({ page }) => {
  await start(page, 49);
  for (const i of [53, 45, 12, 28, 54, 38, 3, 39]) await page.locator(".chess button").nth(i).tap();
  await result(page);
  await expect(page.locator("dialog h3")).toContainText("0 – 1");
});

test("answer ten arithmetic questions and reach the scorecard", async ({ page }) => {
  await start(page, 50);
  for (let k = 0; k < 10; k++) {
    const [a, op, b] = (await page.locator(".quizPrompt").innerText()).split(" ");
    const answer = op === "×" ? Number(a) * Number(b) : Number(a) - Number(b);
    await page
      .locator(".answers")
      .getByRole("button", { name: String(answer), exact: true })
      .tap();
    await button(page, "Správně! Dál").tap();
  }
  await result(page);
  await expect(page.locator("dialog h3")).toContainText("10");
});

test("guide the robot to the star across ten challenge maps", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/");
  await page.locator(".game").nth(49).tap();
  await button(page, "Výzva").tap();
  await page.getByRole("combobox", { name: "Sada", exact: true }).selectOption("6");
  await button(page, "Hrát").tap();
  const cells = page.locator(".robot button");
  for (let k = 0; k < 10; k++) {
    await expect(cells).toHaveCount(49);
    const tiles = await cells.allTextContents();
    const paths = new Map<number, number[]>([[0, []]]);
    for (const [i, path] of paths) {
      for (const j of [i + 1, i + 7, i - 1, i - 7]) {
        if (j < 0 || j >= 49 || paths.has(j) || tiles[j] === "■" || Math.abs((i % 7) - (j % 7)) > 1) continue;
        paths.set(j, [...path, j]);
      }
    }
    const route = paths.get(48);
    if (!route) throw Error("No path");
    for (const j of route) await cells.nth(j).tap();
    await button(page, "Spustit").tap();
    await expect(page.getByText(/^Krok /)).toBeVisible();
    await button(page, "Správně! Dál").tap();
  }
  await result(page);
  await expect(page.locator("dialog h3")).toContainText("10");
});
