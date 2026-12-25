import { test, expect } from "@playwright/test";
test("create and reopen a pixel drawing from local gallery", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Kdo hraje?").click();
  await page.getByText("Vytvořit profil").click();
  await page.locator(".game").getByText("Pixelový sešit").click();
  await page.getByRole("button", { name: "Hrát", exact: true }).tap();
  const canvas = page.locator("canvas");
  const image = () => canvas.evaluate((c) => (c as HTMLCanvasElement).toDataURL());
  const start = await image();
  await canvas.tap({ position: { x: 50, y: 80 } });
  await expect.poll(image).not.toBe(start);
  const painted = await image();
  await page.getByText("Uložit dílo").tap();
  await page.getByRole("button", { name: "Domů", exact: true }).tap();
  await page.reload();
  await page.getByLabel("Kdo hraje?").click();
  await page.getByText("Kočka 1", { exact: true }).click();
  await page.getByLabel("Moje galerie").click();
  await page
    .locator("dialog")
    .getByText(/Pixelový sešit/)
    .tap();
  await expect.poll(image).toBe(painted);
});
test("publish only after a successful test, reopen track and keep the original version", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByText("Připraveno offline").waitFor();
  await context.setOffline(true);
  await page.getByLabel("Kdo hraje?").click();
  await page.getByText("Vytvořit profil").click();
  await page.locator(".game").getByText("Stavitel tratí").click();
  await page.getByRole("button", { name: "Hrát", exact: true }).tap();
  const publish = page.getByText("Do galerie", { exact: true });
  await expect(publish).toBeDisabled();
  await page.getByLabel("Cíl", { exact: true }).tap();
  await page.locator(".draft button").nth(2).tap();
  await page.getByText("Vyzkoušet").tap();
  for (const i of [1, 2]) await page.locator(".draft button").nth(i).tap();
  await publish.tap();
  await page.getByRole("button", { name: "Domů", exact: true }).tap();
  await page.reload();
  await page.getByLabel("Kdo hraje?").click();
  await page.getByText("Kočka 1", { exact: true }).click();
  await page.getByLabel("Moje galerie").click();
  await page
    .locator("dialog")
    .getByText(/Stavitel tratí/)
    .tap();
  await expect(publish).toBeEnabled();
  await page.getByLabel("Stěna", { exact: true }).tap();
  await page.locator(".draft button").nth(1).tap();
  await expect(publish).toBeDisabled();
  await page.getByLabel("Pauza").tap();
  await page.getByRole("button", { name: "Domů", exact: true }).tap();
  await page.getByLabel("Moje galerie").click();
  page.once("dialog", (d) => d.accept());
  await page
    .locator("dialog")
    .getByText(/Stavitel tratí/)
    .tap();
  await expect(publish).toBeEnabled();
});
test("finish the beacon offline, revisit and keep one award", async ({ page, context }) => {
  await page.goto("/");
  await page.getByText("Připraveno offline").waitFor();
  await context.setOffline(true);
  await page.getByLabel("Kdo hraje?").click();
  await page.getByText("Vytvořit profil").click();
  await page.locator(".game").getByText("Cesta za majákem").click();
  await page.getByRole("button", { name: "Hrát", exact: true }).tap();
  const travel = (i: number) => page.locator(".voyage button").nth(i).tap();
  for (const [l, solution] of [
    [22, 23, 24],
    [17, 31],
    [23, 24, 25],
  ].entries()) {
    await page.locator(".choices").first().locator("button").nth(l).tap();
    for (const [item, who] of [
      [40, 8],
      [36, 12],
    ]) {
      await travel(item);
      await travel(who);
      await page.getByText("Předat předmět").tap();
    }
    await page.getByText("Obnovit místnost").tap();
    for (const i of solution) await travel(i);
  }
  await expect(page.locator("dialog").getByText(/Maják svítí/)).toBeVisible();
  await page.getByRole("button", { name: "Domů", exact: true }).tap();
  await page.reload();
  await page.getByLabel("Kdo hraje?").click();
  await page.getByText("Kočka 1", { exact: true }).click();
  await expect(page.locator(".stars")).toHaveText("1");
  await page.locator(".continue").tap();
  await expect(page.getByText(/Pluj, kam chceš/)).toBeVisible();
});
