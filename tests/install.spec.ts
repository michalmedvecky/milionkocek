import { test, expect } from "@playwright/test";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import release from "../docs/release.json" with { type: "json" };
const mime: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};
test("partial installation, retry, cache inventory and server silence", async ({ page }) => {
  let missing = true;
  const requests: string[] = [];
  const server = createServer((req, res) => {
    const path = req.url === "/" ? "/index.html" : (req.url ?? "");
    requests.push(path);
    if (
      (path !== "/sw.js" && !Object.hasOwn(release.files, path)) ||
      (missing && path === "/assets/G09.webp")
    ) {
      res.writeHead(503);
      res.end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": mime[extname(path)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    res.end(readFileSync(`dist${path}`));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw Error("Missing local server");
    await page.goto(`http://127.0.0.1:${address.port}/`);
    await expect(page.getByText("Připraveno offline")).toHaveCount(0);
    await expect(page.getByText(/Stažení selhalo/)).toBeVisible();
    missing = false;
    await page.getByText(/Stažení selhalo/).click();
    await expect(page.getByText("Připraveno offline")).toBeVisible({ timeout: 15000 });
    const inventory = await page.evaluate(async (key) => {
      const cache = await caches.open(`milion-cats-${key}`);
      return (await cache.keys()).map((req) => new URL(req.url).pathname).sort();
    }, release.release);
    expect(inventory).toEqual(Object.keys(release.files).sort());
    requests.length = 0;
    await page.locator(".game").first().click();
    await page.getByRole("button", { name: "Hrát", exact: true }).click();
    await page.locator(".pieces button").first().click();
    await page.locator(".soil button").first().click();
    await page.getByLabel("Pauza").click();
    await page.getByRole("button", { name: "Domů", exact: true }).click();
    expect(requests.filter((path) => path !== "/sw.js")).toEqual([]);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
test("failed update keeps active version and save, later update activates after close", async ({
  page,
  context,
}) => {
  let stage = 0;
  const server = createServer((req, res) => {
    const path = req.url === "/" ? "/index.html" : (req.url ?? "");
    if (
      (path !== "/sw.js" && !Object.hasOwn(release.files, path)) ||
      (stage === 1 && path === "/assets/G20.webp")
    ) {
      res.writeHead(503);
      res.end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": mime[extname(path)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    const file = readFileSync(`dist${path}`);
    res.end(
      path === "/sw.js" && stage
        ? (stage === 2
            ? 'const put=Cache.prototype.put;Cache.prototype.put=function(path,res){if(path==="/assets/G20.webp")throw new DOMException("Quota","QuotaExceededError");return put.call(this,path,res)};\n'
            : "") + file.toString().replace(release.release, `test-update-${stage}`)
        : file,
    );
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw Error("Missing local server");
    const url = `http://127.0.0.1:${address.port}/`;
    await page.goto(url);
    await page.getByText("Připraveno offline").waitFor();
    await page.getByLabel("Kdo hraje?").click();
    await page.getByText("Vytvořit profil").click();
    await page.locator(".game").first().click();
    await page.getByRole("button", { name: "Hrát", exact: true }).click();
    await page.locator(".pieces button").first().tap();
    await page.locator(".soil button").first().tap();
    await expect(page.locator("header b")).not.toHaveText("0 b.");
    const result = await page.locator("header b").textContent();
    await page.getByLabel("Pauza").tap();
    await page.getByRole("button", { name: "Domů", exact: true }).tap();
    const update = () =>
      page.evaluate(async () => {
        const reg = await navigator.serviceWorker.ready;
        await reg.update();
        const worker = reg.installing;
        if (!worker) return reg.waiting?.state;
        return new Promise<string>((resolve) => {
          worker.onstatechange = () => {
            if (["redundant", "installed"].includes(worker.state)) resolve(worker.state);
          };
        });
      });
    stage = 1;
    expect(await update()).toBe("redundant");
    expect(await page.evaluate(() => caches.keys())).toContain(`milion-cats-${release.release}`);
    await page.locator(".continue").tap();
    await expect(page.locator("header b")).toHaveText(result ?? "");
    stage = 2;
    expect(await update()).toBe("redundant");
    expect(await page.evaluate(() => caches.keys())).toContain(`milion-cats-${release.release}`);
    await expect(page.locator("header b")).toHaveText(result ?? "");
    stage = 3;
    expect(await update()).toBe("installed");
    await page.getByLabel("Pauza").tap();
    await page.getByRole("button", { name: "Domů", exact: true }).tap();
    await expect(page.getByText("Aktualizace po zavření všech oken")).toBeVisible();
    await page.close();
    const tab = await context.newPage();
    await tab.goto(url);
    await expect.poll(() => tab.evaluate(() => caches.keys())).toEqual(["milion-cats-test-update-3"]);
    await tab.getByLabel("Kdo hraje?").click();
    await tab.getByText("Kočka 1", { exact: true }).click();
    await tab.locator(".continue").tap();
    await expect(tab.locator("header b")).toHaveText(result ?? "");
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
