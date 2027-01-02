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
