import { test, expect } from "@playwright/test";
test("install, preferences and cold start", async ({ page, context }) => {
  const requests: string[] = [];
  context.on("request", (req) => {
    if (new URL(req.url()).hostname !== "localhost") requests.push(req.url());
  });
  await page.goto("/");
  await expect(page.getByText("Připraveno offline")).toBeVisible();
  await page.getByLabel("Kdo hraje?").click();
  await page.getByPlaceholder("Přezdívka (nepovinná)").fill("Mína");
  await page.getByText("Vytvořit profil").click();
  await page.getByLabel("Nastavení").click();
  await page.getByText("English").click();
  await page.getByLabel("Effects").uncheck();
  await page.getByLabel("Close", { exact: true }).click();
  await page.close();
  await context.setOffline(true);
  const tab = await context.newPage();
  await tab.goto("/");
  await tab.getByLabel("Kdo hraje?").click();
  await tab.getByText("Mína").click();
  await expect(tab.getByLabel("Settings")).toBeVisible();
  await expect(tab.getByLabel("Sound", { exact: true })).toHaveAttribute("aria-pressed", "false");
  expect(requests).toEqual([]);
});
import levels from "../src/games/G02/levels.json" with { type: "json" };
import { mkdirSync } from "node:fs";
test("phone and tablet layouts", async ({ page }) => {
  mkdirSync("docs/screens", { recursive: true });
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1366, 768],
    [568, 320],
    [844, 390],
    [1024, 768],
    [768, 1366],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.getByText("Připraveno offline").waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `docs/screens/library-${width}.png`, fullPage: true });
    await page.screenshot({ path: `docs/screens/home-${width}.png` });
    if (width === 768 && height === 1024) {
      for (const i of [0, 1]) {
        await page.locator(".game").nth(i).tap();
        await page.getByRole("button", { name: "Hrát", exact: true }).tap();
        await page.screenshot({ path: `docs/screens/tablet-G0${i + 1}.png` });
        await page.getByLabel("Pauza").tap();
        await page.getByRole("button", { name: "Domů", exact: true }).tap();
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});
test("finish both games offline", async ({ page, context }) => {
  test.setTimeout(90000);
  await page.goto("/");
  await page.getByText("Připraveno offline").waitFor();
  await context.setOffline(true);
  await page.reload();
  await page.getByLabel("Nastavení").click();
  await page.getByLabel("Omezit pohyb").check();
  await page.getByLabel("Zavřít").click();
  await page.getByText("Vodopád drahokamů").click();
  await page.getByRole("button", { name: "Hrát", exact: true }).tap();
  await page.screenshot({ path: "docs/screens/G02.png" });
  for (const [a, b] of levels[0].path) {
    const cells = page.locator(".board button");
    await cells.nth(a).tap();
    await cells.nth(b).tap();
    await page.waitForTimeout(70);
  }
  await expect(page.getByText("Paráda!")).toBeVisible();
  await page.getByRole("button", { name: "Domů", exact: true }).click();
  await page.getByText("Zahrada tvarů").click();
  await page.getByRole("button", { name: "Hrát", exact: true }).tap();
  await page.screenshot({ path: "docs/screens/G01.png" });
  for (let step = 0; step < 300; step++) {
    if (await page.getByText("Paráda!").isVisible()) break;
    const [k, i] = await page.evaluate(() => {
      const cells = [...document.querySelectorAll(".soil button")];
      for (const [k, p] of [...document.querySelectorAll(".pieces button")].entries()) {
        if (p.hasAttribute("disabled")) continue;
        const offsets = [...p.querySelectorAll(".strip")].flatMap((r, y) =>
          [...r.children].flatMap((tile, x) => (tile.classList.contains("c0") ? [] : [[x, y]])),
        );
        for (let i = 0; i < 81; i++)
          if (offsets.every(([x, y]) => (i % 9) + x < 9 && cells[i + x + 9 * y]?.querySelector(".c0")))
            return [k, i];
      }
      return [-1, -1];
    });
    if (k < 0) {
      await page.waitForTimeout(400);
      continue;
    }
    await page.locator(".pieces button").nth(k).dispatchEvent("click", { detail: 0 });
    await page.locator(".soil button").nth(i).dispatchEvent("click", { detail: 0 });
    await page.waitForTimeout(24);
  }
  await expect(page.getByText("Paráda!")).toBeVisible();
});
test("saved garden and gems survive closing a profile", async ({ page, context }) => {
  await page.goto("/");
  await page.getByText("Připraveno offline").waitFor();
  await page.getByLabel("Kdo hraje?").click();
  await page.getByText("Vytvořit profil").click();
  for (const name of ["Zahrada tvarů", "Vodopád drahokamů"]) {
    await page.locator(".game").getByText(name).click();
    await page.getByRole("button", { name: "Hrát", exact: true }).tap();
    const cells = page.locator(".board button");
    if (name.startsWith("Z")) {
      await page.locator(".pieces button").first().tap();
      await cells.first().tap();
    } else {
      const [a, b] = levels[0].path[0];
      await cells.nth(a).tap();
      await cells.nth(b).tap();
    }
    await expect(page.locator("header b")).not.toHaveText("0 b.");
    const before = await cells.evaluateAll((nodes) => nodes.map((n) => n.getAttribute("aria-label")));
    await page.getByLabel("Pauza").click();
    await page.close();
    await context.setOffline(true);
    page = await context.newPage();
    await page.goto("/");
    await page.getByLabel("Kdo hraje?").click();
    await page.getByText("Kočka 1", { exact: true }).click();
    await page.locator(".continue").click();
    expect(
      await page
        .locator(".board button")
        .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("aria-label"))),
    ).toEqual(before);
    await page.getByLabel("Pauza").click();
    await page.getByRole("button", { name: "Domů", exact: true }).click();
  }
});
test("all published games open first time offline", async ({ page, context }) => {
  test.setTimeout(210000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByText("Připraveno offline").waitFor();
  await page.close();
  await context.setOffline(true);
  page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator(".game").first().waitFor();
  await page.getByLabel("Kdo hraje?").tap();
  await page.getByText("Vytvořit profil").tap();
  const n = await page.locator(".game").count();
  expect(n).toBeGreaterThanOrEqual(58);
  for (let i = Number(process.env.GAME_START ?? 1) - 1; i < n; i++) {
    await page.locator(".game").nth(i).tap();
    await page.getByRole("button", { name: "Hrát", exact: true }).tap();
    await page.locator(".countdown").waitFor({ state: "hidden" });
    await expect(page.locator(".playfield")).toBeVisible();
    // CSS backgrounds and SVG sheets can still be decoding after the first layout.
    await page.locator(".playfield").evaluate(async (field) => {
      const urls = new Set<string>();
      for (const node of field.querySelectorAll("*")) {
        const bg = getComputedStyle(node).backgroundImage;
        for (const m of bg.matchAll(/url\(["']?([^"')]+)["']?\)/g)) urls.add(m[1]);
        if (node instanceof SVGImageElement) urls.add(node.href.baseVal);
      }
      await Promise.all(
        [...urls].map(async (src) => {
          const img = new Image();
          img.src = src;
          try {
            await img.decode();
          } catch {
            throw Error(
              `Failed to decode ${new URL(src, location.href).pathname} in ${field.closest("[data-game]")?.getAttribute("data-game")}`,
            );
          }
        }),
      );
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
    });
    await page.screenshot({ path: `docs/screens/G${String(i + 1).padStart(2, "0")}.png` });
    if (i === 2) {
      await page.locator(".lab button").first().tap();
    }
    if (i === 3) {
      await page.keyboard.press("ArrowDown");
    }
    if (i === 4) {
      await page.locator(".bowl").tap();
      await expect(page.locator(".bowl circle").first()).toBeVisible();
    }
    if (i === 5) {
      await page.locator(".sky button").filter({ hasText: "A" }).first().tap();
    }
    if (i === 6) {
      await page.locator(".ice").tap({ position: { x: 50, y: 350 } });
    }
    if (i === 7) {
      await page.locator(".reaction button").first().tap();
    }
    if (i === 8) {
      await page.locator(".cards button").first().tap();
      await expect(page.locator(".cards svg")).toHaveCount(1);
    }
    if (i === 10 || i === 13) {
      const piece = page.locator(".escape g[role=button]").last();
      await piece.focus();
      await page.keyboard.press("Enter");
      if (i === 10) await page.keyboard.press("Enter");
      await expect(page.locator("header b")).toHaveText("10 b.");
    }
    if (i === 11) await page.getByText("Vystřelit").click();
    if (i === 12) {
      await page.locator(".workshop button:enabled").first().tap();
      await page.getByText("Krok zpět").tap();
    }
    if (i === 14) await page.keyboard.press("d");
    if (i === 15) await page.getByLabel("↑", { exact: true }).tap();
    if (i === 16) await page.locator(".beat").tap();
    if (i === 17 || i === 18) await page.locator(".turns button").first().tap();
    if (i === 19) await page.keyboard.press("ArrowDown");
    if (i === 20) await page.locator(".tug button").first().tap();
    if (i === 21) await page.locator("button.primary").tap();
    if (i === 29) await page.locator(".tankmap").tap();
    if (i === 22 || i === 23) await page.locator(".pads button").first().tap();
    if (i === 24) await page.locator(".turns button").first().tap();
    if (i === 25 || i === 26) {
      await page.locator(".board button").first().tap();
      await page.getByText("Potvrdit tah").tap();
    }
    if (i === 27) await page.getByText("Rozmístit").tap();
    if (i === 28) await page.locator(".golf").tap();
    if (i === 30) await page.locator(".board button").first().tap();
    if (i === 31) await page.locator(".lab button").first().tap();
    if (i === 32) await page.locator(".attic button:enabled").first().tap();
    if (i === 33) await page.locator(".pieces button").first().tap();
    if (i === 34 || i === 35 || i === 36 || i === 37 || i === 39) await page.locator(".stage").tap();
    if (i === 38) await page.locator(".flight").tap();
    if (i === 40 || i === 46) await page.locator("canvas").tap();
    if (i === 41) await page.locator(".palette button").first().tap();
    if (i === 42) await page.locator(".palette button").first().tap();
    if (i === 43) await page.locator(".paper path[role=button]").last().focus();
    if (i === 44) await page.getByLabel("Chytit hvězdu").tap();
    if (i === 45) await page.locator(".toys button").first().tap();
    if (i === 47) await page.locator(".stage").tap();
    if (i === 48) {
      await page.locator(".chess button").nth(52).tap();
      await page.locator(".chess button").nth(36).tap();
    }
    if (i === 49) await page.locator(".answers button").first().tap();
    if (i === 50 || i === 54) await page.locator(".pads button").first().tap();
    if (i === 51) await page.getByText("↖").tap();
    if (i === 52) await page.getByText("Puls").tap();
    if (i === 53) {
      await page.locator(".secretCard").click({ delay: 500 });
      await page.getByText("Předat").tap();
      page.once("dialog", (d) => d.accept());
    }
    if (i === 55) {
      await page.locator(".orchard button").first().tap();
      await page.getByText("Spustit vlnu").tap();
    }
    if (i === 56) await page.locator(".draft button").nth(3).tap();
    if (i === 57) await page.locator(".voyage button").nth(8).tap();
    if (i === 9) {
      await page.waitForTimeout(360);
      await page.locator(".tower").tap();
    }
    await page.getByLabel("Pauza").click();
    await page.getByRole("button", { name: "Domů", exact: true }).click();
  }
  await page.reload();
  await page.getByLabel("Kdo hraje?").tap();
  await page.getByText("Kočka 1", { exact: true }).tap();
  await expect(page.locator(".continue")).toContainText("Cesta za majákem");
  expect(errors).toEqual([]);
});
test("multitouch hockey and reaction zones", async ({ page, context }) => {
  await page.goto("/");
  const cdp = await context.newCDPSession(page);
  const send = (type: "touchStart" | "touchEnd", touchPoints: { x: number; y: number; id: number }[]) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  for (const i of [6, 7]) {
    await page.locator(".game").nth(i).tap();
    await page.locator("select").selectOption(i === 6 ? "2" : "4");
    await page.getByRole("button", { name: "Hrát", exact: true }).tap();
    await page.locator(".countdown").waitFor({ state: "hidden" });
    const b = await page.locator(".ice,.reaction").boundingBox();
    if (!b) throw Error("Missing arena");
    const points = Array.from({ length: i === 6 ? 2 : 4 }, (_, id) => ({
      id: id + 1,
      x: b.x + b.width * (id % 2 ? 0.8 : 0.2),
      y: b.y + b.height * ((i === 6 ? id === 1 : id > 1) ? 0.8 : 0.2),
    }));
    await send("touchStart", points);
    await page.waitForTimeout(250);
    if (i === 6) {
      const positions = await page
        .locator(".ice g circle")
        .evaluateAll((nodes) => nodes.map((el) => Number(el.getAttribute("cx"))));
      expect(positions[0]).toBeGreaterThan(180);
      expect(positions[1]).toBeLessThan(110);
    } else await expect(page.getByText(/Brzy/)).toHaveCount(4);
    await send("touchEnd", []);
    await page.getByLabel("Pauza").tap();
    await page.getByRole("button", { name: "Domů", exact: true }).tap();
  }
});
test("the magic phone filters local games and sets player count", async ({ page, context }) => {
  await page.goto("/");
  await page.getByText("Připraveno offline").waitFor();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Přeji si…" }).tap();
  await page.getByLabel("Moje přání").fill("závody pro dva");
  await page.screenshot({ path: "docs/screens/wish-390.png" });
  await page.locator(".wishRow").first().tap();
  await expect(page.getByRole("heading", { name: "Kapesní závody" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Hráči", exact: true })).toHaveValue("2");
});
