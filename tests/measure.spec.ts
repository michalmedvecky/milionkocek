import { test, expect } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { cpus, platform, release } from "node:os";
import manifest from "../docs/release.json" with { type: "json" };
declare global {
  interface Window {
    busyFrames: Set<number>;
    loops: Set<number>;
    activeSounds: Set<AudioScheduledSourceNode>;
  }
}
test("measure prepared opening and twenty transitions", async ({ page, context, browserName, browser }) => {
  test.setTimeout(155000);
  await context.addInitScript(() => {
    const frames = new Set<number>(),
      loops = new Set<number>(),
      sounds = new Set<AudioScheduledSourceNode>();
    window.busyFrames = frames;
    window.loops = loops;
    window.activeSounds = sounds;
    const schedule = window.requestAnimationFrame.bind(window),
      cancel = window.cancelAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => {
      const id = schedule((t) => {
        frames.delete(id);
        f(t);
      });
      frames.add(id);
      return id;
    };
    window.cancelAnimationFrame = (id) => {
      frames.delete(id);
      cancel(id);
    };
    const scope: Window = window;
    const every = scope.setInterval.bind(window),
      stop = scope.clearInterval.bind(window);
    scope.setInterval = (...args: Parameters<typeof every>) => {
      const id = every(...args);
      loops.add(id);
      return id;
    };
    scope.clearInterval = (id?: number) => {
      if (id !== undefined) loops.delete(id);
      stop(id);
    };
    const start = AudioScheduledSourceNode.prototype.start;
    AudioScheduledSourceNode.prototype.start = function (this: AudioScheduledSourceNode, when?: number) {
      sounds.add(this);
      this.addEventListener("ended", () => sounds.delete(this), { once: true });
      start.call(this, when);
    };
  });
  const res = await page.goto("/");
  expect(res?.headers()["content-security-policy"]).toContain("default-src 'self'");
  await page.getByText("Připraveno offline").waitFor();
  await page.close();
  await context.setOffline(true);
  const tab = await context.newPage();
  await tab.goto("/");
  await tab.locator(".game").first().waitFor();
  const openMs = await tab.evaluate(() => Math.round(performance.now()));
  await tab.getByText("Připraveno offline").waitFor();
  const verifiedMs = await tab.evaluate(() => Math.round(performance.now()));
  const heap = async () =>
    browserName === "chromium"
      ? await tab.evaluate(
          () => (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize,
        )
      : undefined;
  const before = await heap();
  const sample: number[] = [];
  await tab.getByLabel("Nastavení").click();
  await tab.getByText("Hudba", { exact: true }).click();
  await tab.getByLabel("Zavřít").click();
  for (let i = 0; i < 20; i++) {
    const game = [4, 14, 46][i % 3];
    await tab.locator(".game").nth(game).tap();
    await tab.getByRole("button", { name: i < 3 ? "Hrát" : "Pokračovat", exact: true }).tap();
    await tab.locator(".countdown").waitFor({ state: "hidden" });
    if (!i) {
      await tab.locator(".bowl").tap();
      sample.push(
        ...(await tab.evaluate(async () => {
          const dt: number[] = [];
          let last = 0;
          while (dt.length < 90) {
            const now = await new Promise<number>((resolve) => requestAnimationFrame(resolve));
            if (last) dt.push(now - last);
            last = now;
          }
          return dt;
        })),
      );
    }
    await tab.getByLabel("Pauza").tap();
    await tab.getByRole("button", { name: "Domů", exact: true }).tap();
    await expect.poll(() => tab.evaluate(() => [window.busyFrames.size, window.loops.size])).toEqual([0, 0]);
  }
  await tab.waitForTimeout(500);
  const audio = await tab.evaluate(() => window.activeSounds.size);
  const after = await heap();
  const metrics = {
    build: manifest.release,
    system: [platform(), release(), cpus()[0]?.model],
    browser: browserName,
    version: browser.version(),
    viewport: tab.viewportSize(),
    openMs,
    verifiedMs,
    frames: sample.length,
    averageFps: Math.round((sample.length * 1000) / sample.reduce((r, n) => r + n)),
    p95FrameMs: Math.round(sample.sort((a, b) => a - b)[Math.floor(sample.length * 0.95)] * 10) / 10,
    transitions: 20,
    activeAudioNodes: audio,
    heapBefore: before,
    heapAfter: after,
  };
  writeFileSync(`docs/measure-${browserName}.json`, JSON.stringify(metrics, null, 2));
  expect(audio).toBe(0);
});
