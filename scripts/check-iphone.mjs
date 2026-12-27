import { webkit } from "@playwright/test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const wanted = JSON.parse(readFileSync("docs/release.json", "utf8"));
const deployment = process.argv[2];
const { url, release } = deployment
  ? { url: new URL(deployment).href, release: wanted.release }
  : JSON.parse(readFileSync(".iphone/ready.json", "utf8"));
assert.equal(release, wanted.release);
const browser = await webkit.launch();
try {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  });
  const errors = [];
  ctx.on("page", (p) => {
    p.on("pageerror", (err) => errors.push(String(err)));
  });
  let page = await ctx.newPage();
  const res = await page.goto(url);
  assert.equal(res.status(), 200);
  assert.equal(await page.evaluate(() => window.isSecureContext), true);
  await page.getByText("Připraveno offline").waitFor({ timeout: 40000 });
  const inventory = await page.evaluate(
    async (key) =>
      (await (await caches.open("milion-cats-" + key)).keys()).map((q) => new URL(q.url).pathname).sort(),
    release,
  );
  assert.deepEqual(inventory, Object.keys(wanted.files).sort());
  console.log(new URL(url).protocol, res.status(), "verified assets", inventory.length);
  await page.close();
  await ctx.setOffline(true);
  page = await ctx.newPage();
  await page.goto(url);
  await page.getByText("Připraveno offline").waitFor();
  const cards = page.locator(".game");
  assert.equal(await cards.count(), 58);
  page.on("dialog", (d) => d.accept());
  for (let n = 0; n < 58; n++) {
    const id = "G" + String(n + 1).padStart(2, "0");
    await cards.nth(n).tap();
    await page.getByRole("button", { name: "Hrát", exact: true }).tap();
    await page.locator('.session[data-game="' + id + '"] .playfield').waitFor();
    await page.locator(".countdown").waitFor({ state: "hidden" });
    await page.locator(".playfield").evaluate(async (element) => {
      const images = new Set();
      for (const el of element.querySelectorAll("*")) {
        const bg = getComputedStyle(el).backgroundImage;
        for (const match of bg.matchAll(/url\(["']?([^"')]+)["']?\)/g)) images.add(match[1]);
        if (el instanceof SVGImageElement) images.add(el.href.baseVal);
      }
      await Promise.all(
        [...images].map((src) => {
          let im = new Image();
          im.src = src;
          return im.decode().catch(() => {
            throw Error("Image decoding failed for " + new URL(src, location.href).pathname);
          });
        }),
      );
    }).catch((error) => { throw Error(id + " · " + error.message); });
    if (!deployment && [1, 16, 43, 58].includes(n + 1)) await page.screenshot({ path: ".iphone/" + id + ".png" });
    await page.getByLabel("Pauza").tap();
    await page.getByRole("button", { name: "Domů", exact: true }).tap();
    if ((n + 1) % 10 === 0 || n === 57) console.log("offline", n + 1);
  }
  await page.reload();
  await page.locator(".game").first().waitFor();
  assert.deepEqual(errors, []);
  console.log("OK", release);
} finally {
  await browser.close();
}
