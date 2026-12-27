import { test, expect } from "@playwright/test";

test("multitouch drag, cancellation and release", async ({ page, context }) => {
  await page.goto("/");
  await page.getByText("Připraveno offline").waitFor();
  const cdp = await context.newCDPSession(page);
  const touch = (
    type: "touchStart" | "touchMove" | "touchEnd" | "touchCancel",
    touchPoints: { x: number; y: number; id: number }[] = [],
  ) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  const play = async (n: number) => {
    await page
      .locator(".game")
      .nth(n - 1)
      .tap();
    await page.getByRole("button", { name: "Hrát", exact: true }).tap();
    await page.locator(".countdown").waitFor({ state: "hidden" });
  };
  const home = async () => {
    await page.getByLabel("Pauza").tap();
    await page.getByRole("button", { name: "Domů", exact: true }).tap();
  };
  await play(5);
  const bowl = page.locator(".bowl");
  const b = await bowl.boundingBox();
  if (!b) throw Error("Missing fruit bowl");
  const point = { id: 1, x: b.x + b.width * 0.2, y: b.y + b.height * 0.6 };
  await touch("touchStart", [point]);
  await touch("touchCancel");
  await expect(bowl.locator(":scope > g")).toHaveCount(1);
  await touch("touchStart", [point]);
  await touch("touchMove", [{ ...point, x: b.x + b.width * 0.8 }]);
  await touch("touchEnd");
  await expect(bowl.locator(":scope > g")).toHaveCount(2);
  await expect(bowl.locator(":scope > g").last()).toHaveAttribute("transform", /^translate\(2[34]/);
  await home();
  await play(23);
  const pad = page.locator(".pads button").first(),
    r = await pad.boundingBox();
  if (!r) throw Error("Missing thumb control");
  const origin = { id: 1, x: r.x + r.width / 2, y: r.y + r.height / 2 };
  await touch("touchStart", [origin]);
  await touch("touchMove", [{ ...origin, x: origin.x + 32 }]);
  await expect(pad).toHaveAttribute("data-drag", "true");
  await touch("touchCancel");
  await expect(pad).not.toHaveAttribute("data-drag", "true");
  await home();
  await play(47);
  const canvas = await page.locator("canvas").boundingBox();
  if (!canvas) throw Error("Missing pixel canvas");
  const pixel = { id: 1, x: canvas.x + canvas.width * 0.5, y: canvas.y + canvas.height * 0.5 };
  await touch("touchStart", [pixel]);
  await touch("touchMove", [{ ...pixel, x: pixel.x + 62 }]);
  await expect(page.locator(".lens")).toBeVisible();
  await touch("touchCancel");
  await expect(page.locator(".lens")).toHaveCount(0);
  await expect(page.getByLabel("Zpět", { exact: true })).toBeDisabled();
  await touch("touchStart", [pixel]);
  await touch("touchMove", [{ ...pixel, x: pixel.x + 62 }]);
  await touch("touchEnd");
  await expect(page.getByLabel("Zpět", { exact: true })).toBeEnabled();
  await home();
  await play(49);
  const cells = page.locator(".chess button");
  async function center(i: number) {
    const box = await cells.nth(i).boundingBox();
    if (!box) throw Error("Missing square");
    return { id: 1, x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }
  await touch("touchStart", [await center(52)]);
  await touch("touchMove", [await center(36)]);
  await touch("touchEnd");
  await expect(page.locator(".moves")).toContainText("e4");
});

test("multitouch pulse while steering and cancellation", async ({ page, context }) => {
  await page.goto("/");
  await page.locator(".game").nth(52).tap();
  await page.getByRole("button", { name: "Hrát", exact: true }).tap();
  await page.locator(".countdown").waitFor({ state: "hidden" });
  const cdp = await context.newCDPSession(page);
  const pad = page.locator(".pads button"),
    pulse = page.locator(".playfield .choices button").first();
  const a = await pad.boundingBox(),
    b = await pulse.boundingBox();
  if (!a || !b) throw Error("Missing controls");
  const left = { id: 1, x: a.x + a.width / 2, y: a.y + a.height / 2 },
    right = { id: 2, x: b.x + b.width / 2, y: b.y + b.height / 2 };
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [left] });
  left.x += 24;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [left] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [left, right] });
  await expect(pad).toHaveAttribute("data-drag", "true");
  await expect(pulse).toHaveText("Pulsuje");
  await cdp.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
  await expect(pad).not.toHaveAttribute("data-drag", "true");
  await expect(pulse).toHaveText("Drž puls");
});
