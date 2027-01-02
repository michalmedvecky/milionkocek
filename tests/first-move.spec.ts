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
