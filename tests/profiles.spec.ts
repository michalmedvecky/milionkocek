import { test, expect } from "@playwright/test";
test("two saves stay separate, deletion leaves other profile and hidden routes protected", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByText("Připraveno offline").waitFor();
  await context.setOffline(true);
  const home = async () => {
    await page.getByLabel("Pauza").tap();
    await page.getByRole("button", { name: "Domů", exact: true }).tap();
  };
  const labels = () =>
    page.locator(".soil button").evaluateAll((cells) => cells.map((c) => c.getAttribute("aria-label")));
  const boards = [];
  for (const [i, name] of ["Měsíc", "Slunce"].entries()) {
    await page.getByLabel("Kdo hraje?").tap();
    await page.getByPlaceholder("Přezdívka (nepovinná)").fill(name);
    await page.getByText("Vytvořit profil").tap();
    await expect(page.locator(".continue")).toHaveCount(0);
    await page.locator(".game").first().tap();
    await page.getByRole("button", { name: "Hrát", exact: true }).tap();
    await page.locator(".pieces button").first().tap();
    await page
      .locator(".soil button")
      .nth(i * 36)
      .tap();
    boards.push(await labels());
    await home();
  }
  expect(boards[0]).not.toEqual(boards[1]);
  await page.reload();
  await page.getByLabel("Kdo hraje?").tap();
  await page.getByText("Měsíc", { exact: true }).tap();
  await page.locator(".continue").tap();
  expect(await labels()).toEqual(boards[0]);
  await home();
  await page.getByLabel("Nastavení").tap();
  await page.getByText("Pro rodiče").tap();
  await page.locator("input[type=password]").fill("6845");
  page.once("dialog", (d) => d.accept("6845"));
  await page.getByText("Uložit PIN").tap();
  await page.getByLabel("Zahrada tvarů", { exact: true }).uncheck();
  await page.getByText("Změnit PIN a spravovat data").tap();
  const confirmed = page.waitForEvent("dialog").then((d) => d.accept());
  await page.getByRole("button", { name: /Smazat profil/ }).tap();
  await confirmed;
  await expect(page.locator("dialog")).toHaveCount(0);
  await expect(page.locator("main")).toHaveAttribute("aria-busy", "false");
  await expect(page.locator("main > aside")).toHaveCount(0);
  await page.reload();
  await page.getByLabel("Kdo hraje?").tap();
  await expect(page.getByText("Měsíc", { exact: true })).toHaveCount(0);
  await page.getByText("Slunce", { exact: true }).tap();
  await expect(page.locator(".continue")).toHaveCount(0);
  await page.getByText("Přeji si…").tap();
  await page.getByLabel("Moje přání").fill("zahrada");
  await expect(page.locator(".wishRow").getByText("Zahrada tvarů")).toHaveCount(0);
  await page.getByLabel("Zavřít").tap();
  await page.getByLabel("Nastavení").tap();
  await page.getByText("Pro rodiče").tap();
  await page.locator("input[type=password]").fill("6845");
  await page.getByText("Odemknout").tap();
  await page.getByLabel("Zahrada tvarů", { exact: true }).check();
  await page.getByLabel("Zavřít").tap();
  await page.locator(".continue").tap();
  expect(await labels()).toEqual(boards[1]);
});
test("English keyboard play, reduced motion and portrait rotation", async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByText("Připraveno offline").waitFor();
  await context.setOffline(true);
  await page.getByLabel("Nastavení").click();
  await page.getByText("English").click();
  await expect(page.getByLabel("Reduce motion")).toBeChecked();
  await page.getByLabel("Close", { exact: true }).click();
  await page.locator(".game").first().focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Play", exact: true }).press("Enter");
  await page.locator(".pieces button").first().press("Enter");
  await page.locator(".soil button").first().press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.locator("header b")).not.toHaveText("0 pts");
  const score = await page.locator("header b").textContent();
  await page.setViewportSize({ width: 844, height: 390 });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Paused" })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 568 });
  await page.getByRole("button", { name: "Resume", exact: true }).press("Enter");
  expect(await page.locator("header b").textContent()).toEqual(score);
});
