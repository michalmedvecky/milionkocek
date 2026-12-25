import { test, expect } from "@playwright/test";
test("repeated cold starts and reloads with the network disabled", async ({ page, context }) => {
  test.setTimeout(50000);
  await page.goto("/");
  await page.getByText("Připraveno offline").waitFor();
  await page.close();
  await context.setOffline(true);
  for (let i = 0; i < 5; i++) {
    const tab = await context.newPage();
    await tab.goto("/");
    await expect(tab.getByText("Připraveno offline")).toBeVisible();
    await expect(tab.locator(".game")).toHaveCount(58);
    await tab.reload();
    await expect(tab.getByText("Připraveno offline")).toBeVisible();
    await expect(tab.locator(".game")).toHaveCount(58);
    await tab.close();
  }
});
