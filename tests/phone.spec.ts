import { test, expect } from "@playwright/test";
import { writeFileSync } from "node:fs";
test("58 games fit narrow phones in both orientations", async ({ page, browserName }) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("dialog", (d) => d.accept());
  await page.goto("/");
  await page.getByText("Připraveno offline").waitFor();
  const results = [];
  for (const multi of [false, true])
    for (let i = 0; i < 58; i++) {
      await page
        .locator(".game")
        .nth(i)
        .evaluate((b: HTMLButtonElement) => b.click());
      if (multi) {
        await page.getByRole("button", { name: "Hrát", exact: true }).waitFor();
        const select = page.locator("dialog label").filter({ hasText: "Hráči" }).locator("select");
        if (!(await select.count())) {
          await page.keyboard.press("Escape");
          continue;
        }
        const max = await select.locator("option").last().innerText();
        await select.selectOption({ label: max });
      }
      await page
        .getByRole("button", { name: "Hrát", exact: true })
        .evaluate((b: HTMLButtonElement) => b.click());
      await page.locator(".session").waitFor();
      for (const [width, height] of [
        [320, 568],
        [375, 667],
        [430, 932],
        [667, 375],
        [568, 320],
        [844, 390],
        [390, 844],
      ]) {
        await page.setViewportSize({ width, height });
        const stats = await page.locator(".playfield").evaluate(async (el) => {
          await document.fonts.ready;
          const children = [...el.children].map((c) => {
            const r = c.getBoundingClientRect();
            return [c.getAttribute("class") || c.tagName, Math.round(r.width), Math.round(r.height)];
          });
          const rect = el.getBoundingClientRect();
          return {
            id: el.closest(".session")?.getAttribute("data-game"),
            width: innerWidth,
            height: innerHeight,
            horizontal: document.documentElement.scrollWidth - innerWidth,
            clipped: [...el.querySelectorAll(".choices button,.answers button,.turns button")]
              .filter((b) => b.scrollWidth > b.clientWidth + 1)
              .map((b) => b.textContent),
            excess: Math.ceil(rect.bottom + scrollY) - innerHeight,
            children,
          };
        });
        if (process.env.CARDS_QA && [390, 568, 844].includes(width))
          await page.screenshot({
            style: ".countdown{display:none}",
            path: `/tmp/kocek-${multi ? "multi" : "one"}-${stats.id}-${width}.png`,
          });
        results.push({ ...stats, multi });
        if (stats.horizontal > 0 || stats.excess > 0 || stats.clipped.length)
          errors.push([multi, stats.id, width, stats.horizontal, stats.excess, stats.clipped].join("/"));
      }
      await page
        .locator(".session header button")
        .first()
        .evaluate((b: HTMLButtonElement) => b.click());
      await page
        .getByRole("button", { name: "Domů", exact: true })
        .evaluate((b: HTMLButtonElement) => b.click());
    }
  writeFileSync(`docs/phone-${browserName}.json`, JSON.stringify(results));
  expect(results.filter((s) => s.multi).length).toBeGreaterThan(30);
  expect(errors).toEqual([]);
});

test("phone drags, zoom, undo and hints", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Připraveno offline").waitFor();
  async function play(id: number) {
    await page
      .locator(".game")
      .nth(id - 1)
      .tap();
    await page.getByRole("button", { name: "Hrát", exact: true }).tap();
    await page.locator(".countdown").waitFor({ state: "hidden" });
  }
  async function home() {
    await page.getByLabel("Pauza").tap();
    await page.getByRole("button", { name: "Domů", exact: true }).tap();
  }
  const drag = async (selector: string, from: number, to: number) => {
    const cells = page.locator(selector);
    const a = await cells.nth(from).boundingBox(),
      b = await cells.nth(to).boundingBox();
    if (!a || !b) throw Error(selector);
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.up();
  };
  await play(41);
  await page.getByText(/Najít políčko/).tap();
  await page.getByLabel("Posouvat plátno").tap();
  await expect(page.getByLabel("Posouvat plátno")).toHaveAttribute("aria-pressed", "true");
  await home();
  await play(48);
  const undo = page.getByLabel("Vrátit tah");
  await expect(undo).toBeDisabled();
  await page.locator(".stage").tap();
  await expect(undo).toBeEnabled();
  await undo.tap();
  await expect(undo).toBeDisabled();
  await home();
  await play(49);
  await drag(".chess button", 52, 36);
  await expect(page.locator(".moves")).toContainText("e4");
  await home();
  await play(57);
  await drag(".draft button", 1, 7);
  for (let i = 1; i <= 7; i++)
    await expect(page.locator(".draft button").nth(i)).toHaveAttribute("aria-label", /Stěna/);
  await home();
  await play(58);
  await page.getByText("Rada", { exact: true }).tap();
  await expect(page.locator(".voyage [data-guide=true]")).toHaveCount(1);
  await page.locator(".voyage [data-guide=true]").locator("..").tap();
  await expect(page.locator(".voyage [data-guide=true]").locator("..")).toHaveAttribute("aria-label", "Míca");
});

test("illustrated playfields support preview, correction and cancellation", async ({ page }) => {
  test.setTimeout(80000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto("/");
  await page.getByText("Připraveno offline").waitFor();
  async function play(id: number) {
    await page
      .locator(".game")
      .nth(id - 1)
      .tap();
    await page.getByRole("button", { name: "Hrát", exact: true }).tap();
    await page.locator(".countdown").waitFor({ state: "hidden" });
  }
  async function home() {
    await page.getByLabel("Pauza").tap();
    await page.getByRole("button", { name: "Domů", exact: true }).tap();
  }
  async function aim(selector: string, i = 0) {
    const box = await page.locator(selector).nth(i).boundingBox();
    if (!box) throw Error(selector);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  }
  for (const id of [3, 32]) {
    await play(id);
    const flasks = page.locator(".lab button");
    const counts = await flasks.evaluateAll((nodes) => nodes.map((el) => el.querySelectorAll("b").length));
    const src = counts.findIndex((n) => n > 0),
      dest = counts.indexOf(0);
    expect(dest).toBeGreaterThanOrEqual(0);
    await aim(".lab button", src);
    await page.mouse.down();
    await aim(".lab button", dest);
    await page.mouse.up();
    expect(await flasks.nth(dest).locator("b").count()).toBeGreaterThan(0);
    await page.getByText("Krok zpět").tap();
    await expect(flasks.nth(dest).locator("b")).toHaveCount(0);
    await home();
  }
  await play(27);
  await aim(".discs button", 1);
  await page.mouse.down();
  await expect(page.locator(".discs button").nth(36).locator(".counter")).toBeVisible();
  await aim(".discs button", 3);
  await page.mouse.up();
  await expect(page.locator(".discs button").nth(38).locator(".counter")).toBeVisible();
  await page.getByText("Potvrdit tah").tap();
  await expect(page.locator(".discs button").nth(38)).toHaveAttribute("aria-label", "39 · 1");
  await home();
  await play(28);
  await aim(".sea button", 0);
  await page.mouse.down();
  await expect(page.locator(".fleetHint")).toHaveCount(4);
  await page.mouse.move(2, 2);
  await page.mouse.up();
  await expect(page.locator(".sea .imprint")).toHaveCount(0);
  await page.locator(".sea button").first().tap();
  await expect(page.locator(".sea .imprint")).toHaveCount(4);
  await home();
  await play(29);
  await page.locator(".golf").tap();
  await expect(page.locator(".playfield p")).toContainText("0/8");
  await aim(".golf");
  await page.mouse.down();
  await page.mouse.move(191, 420);
  await page.mouse.up();
  await expect(page.locator(".playfield p")).toContainText("1/8");
  await home();
  await play(43);
  await expect(page.locator(".palette .imprint")).toHaveCount(36);
  const piece = page.locator(".house button").first();
  const old = await piece.getAttribute("style");
  await aim(".house button");
  await page.mouse.down();
  await aim(".house");
  await page.mouse.up();
  await expect(piece).not.toHaveAttribute("style", old ?? "");
  await home();
  await play(47);
  await aim("canvas");
  await page.mouse.down();
  await expect(page.locator(".lens b")).toHaveCount(9);
  await page.mouse.up();
  await expect(page.locator(".lens")).toHaveCount(0);
  await expect(page.getByLabel("Zpět", { exact: true })).toBeEnabled();
  await home();
  await play(49);
  await aim(".chess button", 52);
  await page.mouse.down();
  await expect(page.locator(".chess .legal")).toHaveCount(2);
  await aim(".chess button", 36);
  await page.mouse.up();
  await expect(page.locator(".moves")).toContainText("e4");
  await home();
  await play(52);
  await page.locator(".tankmap").tap({ position: { x: 87, y: 242 } });
  await expect(page.locator(".tankmap image")).toHaveCount(7);
  expect(errors).toEqual([]);
});
