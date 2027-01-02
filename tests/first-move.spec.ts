import { expect, test, type Page } from "@playwright/test";
async function open(page: Page, id: number) {
  await page.goto("/");
  await page
    .locator(".game")
    .nth(id - 1)
    .tap();
  await page.getByRole("button", { name: "Hrát", exact: true }).tap();
  await page.locator(".countdown").waitFor({ state: "hidden" });
  return page.locator(".playfield");
}
for (const id of [2, 31])
  test(`G${id}: marked swap works with two taps`, async ({ page }) => {
    const field = await open(page, id);
    const pair = field.locator(".water .suggested");
    await expect(pair).toHaveCount(2);
    const indices = await pair.evaluateAll((nodes) =>
      nodes.map((el) =>
        Array.from(document.querySelectorAll(".water button")).findIndex((button) => button.contains(el)),
      ),
    );
    const status = await field.locator(".gemgoal").innerText();
    for (const i of indices) await field.locator(".water button").nth(i).tap();
    await expect(field.locator(".gemgoal")).not.toHaveText(status);
  });
for (const id of [3, 32])
  test(`G${id}: reject an illegal pour and keep the original selection`, async ({ page }) => {
    const field = await open(page, id);
    const original = field.locator(".lab button:has(b)").first();
    await original.tap();
    const bad = field.locator(".lab button[data-target=false][aria-pressed=false]");
    await bad.first().tap();
    await expect(original).toHaveAttribute("aria-pressed", "true");
    await expect(field.locator("small")).toContainText(/místo|liší/);
    await field.locator(".lab button[data-target=true]").first().tap();
    await expect(field.getByText("Krok zpět")).toBeEnabled();
  });
for (const id of [11, 14])
  test(`G${id}: tap the highlighted arrow to leave`, async ({ page }) => {
    const field = await open(page, id);
    await field.locator(".escape [data-example=true]").tap();
    if (id === 11) await field.getByText("Vyjet").tap();
    await expect(page.locator("header b")).toHaveText("10 b.");
  });
test("the first jump waits for the player, then clears the obstacle", async ({ page }) => {
  const field = await open(page, 17);
  const prompt = field.getByText("Teď klepni a skoč!");
  await expect(prompt).toBeVisible({ timeout: 6000 });
  await page.waitForTimeout(900);
  await expect(prompt).toBeVisible();
  await field.locator(".beat").tap();
  await page.waitForTimeout(650);
  await expect(field.locator("p")).toContainText("Pokus 1");
});
test("the planet gives no rival a head start", async ({ page }) => {
  const field = await open(page, 20);
  await page.waitForTimeout(1200);
  await expect(field.locator("p")).toContainText("120 s");
  const port = await field.locator(".port").boundingBox();
  if (!port) throw Error("port");
  await page.mouse.move(port.x + 50, port.y + 50);
  await page.mouse.down();
  await page.mouse.move(port.x + 120, port.y + 95);
  await expect(field.locator("p")).toContainText("119 s");
  await page.mouse.up();
});
for (const [id, selector] of [
  [23, ".arena"],
  [24, ".arena"],
  [51, ".tankmap"],
  [53, ".tankmap"],
  [55, ".stage"],
] as const) {
  test(`G${id}: solo board waits for a drag and releases the pad`, async ({ page }) => {
    const field = await open(page, id);
    const board = field.locator(selector);
    await expect(board).toBeVisible();
    const score = field.locator("p,b").first();
    const initial = await score.innerText();
    await page.waitForTimeout(1150);
    await expect(score).toHaveText(initial);
    const rect = await board.boundingBox();
    if (!rect) throw Error("Missing board");
    const x = rect.x + rect.width / 2,
      y = rect.y + rect.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 26, y);
    const pad = field.locator(".pads button").first();
    await expect(pad).toHaveAttribute("data-drag", "true");
    await expect(score).not.toHaveText(initial);
    await page.mouse.up();
    await expect(pad).not.toHaveAttribute("data-drag", "true");
    if (id === 55) {
      const jump = field.locator(".relayJump");
      await jump.tap();
      await expect(jump).toBeDisabled();
    }
  });
}
test("G55: multitouch jump while steering on the track", async ({ page, context }) => {
  const field = await open(page, 55),
    jump = field.locator(".relayJump");
  const a = await field.locator(".stage").boundingBox(),
    b = await jump.boundingBox();
  if (!a || !b) throw Error("Missing controls");
  const cdp = await context.newCDPSession(page);
  const one = { id: 1, x: a.x + a.width / 2, y: a.y + a.height / 2 },
    two = { id: 2, x: b.x + b.width / 2, y: b.y + b.height / 2 };
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [one] });
  one.x += 21;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [one] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [one, two] });
  await expect(jump).toBeDisabled();
  await expect(field.locator(".pads button").first()).toHaveAttribute("data-drag", "true");
  await cdp.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
  await expect(field.locator(".pads button").first()).not.toHaveAttribute("data-drag", "true");
});
test("G38: first balloons wait for an actual hit", async ({ page }) => {
  const field = await open(page, 38);
  const first = field.locator(".stage > g").first();
  await expect(first).toBeVisible();
  await page.waitForTimeout(1450);
  await expect(field.locator("p")).toContainText("60 s");
  const pt = await first.evaluate((node) => {
    const matrix = (node as SVGGraphicsElement).getScreenCTM();
    if (!matrix) throw Error("Missing balloon transform");
    const p = new DOMPoint(0, 0).matrixTransform(matrix);
    return [p.x, p.y];
  });
  await page.touchscreen.tap(pt[0], pt[1]);
  await expect(field.locator("p")).toHaveText(/^[1-9]/);
  await expect(field.locator("p")).toContainText("59 s");
});
test("G40: first tap starts automatic bouncing", async ({ page }) => {
  const field = await open(page, 40);
  await expect(field.locator("small")).toContainText("první skok");
  await field.locator(".stage").tap();
  await expect(field.locator("p")).toHaveText(/^[1-9]/);
});
test("G49: keep the piece after a stray tap", async ({ page }) => {
  const field = await open(page, 49);
  const squares = field.locator(".chess button");
  await squares.nth(52).tap();
  await squares.nth(28).tap();
  await expect(field.locator("p").first()).toContainText("Sem nemůžeš");
  await squares.nth(36).tap();
  await expect(field).toContainText("e2–e4");
});
test("G50: first miss gives a comparison, then a correction", async ({ page }) => {
  const field = await open(page, 50);
  const [a, op, b] = (await field.locator(".quizPrompt").innerText()).split(" ");
  const n = op === "×" ? Number(a) * Number(b) : Number(a) - Number(b);
  const buttons = field.locator(".answers button");
  const choices = (await buttons.allTextContents()).map(Number);
  const wrong = choices.findIndex((v) => v !== n);
  await buttons.nth(wrong).tap();
  await expect(field).toContainText(choices[wrong] > n ? "Výsledek je menší" : "Výsledek je větší");
  await buttons.nth(choices.indexOf(n)).tap();
  await expect(field).toContainText("Opraveno");
});
test("G52: choose a piece without losing time, then tap a bridge", async ({ page }) => {
  const field = await open(page, 52);
  await field.getByLabel(/Střelec/).tap();
  await page.waitForTimeout(2400);
  const board = field.locator(".tankmap");
  await expect(board.locator("image")).toHaveCount(6);
  const r = await board.boundingBox();
  if (!r) throw Error("Forts missing");
  await page.touchscreen.tap(r.x + r.width * 0.27, r.y + r.height * 0.5);
  await expect(board.locator("image")).toHaveCount(7);
  await expect(field).toContainText("Počkej");
});
test("G57: editor explains blocked walks", async ({ page }) => {
  const field = await open(page, 57);
  await field.locator(".draft button").nth(1).tap();
  await field.getByText("Vyzkoušet", { exact: true }).tap();
  await field.locator(".draft button").nth(1).tap();
  await expect(field).toContainText("zeď");
  await field.locator(".draft button").nth(3).tap();
  await expect(field).toContainText("sousední");
});
test("G35: take time to read, then steer the ball up the track", async ({ page }) => {
  const field = await open(page, 35);
  const stage = field.locator(".stage");
  await expect(stage).toBeVisible();
  await page.waitForTimeout(500);
  await expect(field.locator("p")).toContainText("0.0 s");
  const rect = await stage.boundingBox();
  if (!rect) throw Error("No track");
  const x = rect.x + rect.width / 2,
    y = rect.y + rect.height * 0.8;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 8, y - 42);
  await expect(field.locator("p")).toContainText(/[1-9]\d*%/);
  await page.mouse.up();
});
