import { test, expect } from "@playwright/test";
for (const players of [2, 4])
  test(`family cup ${players} players`, async ({ page }) => {
    test.setTimeout(80000);
    await page.goto("/");
    await page.getByLabel("Kdo hraje?").click();
    await page.getByText("Vytvořit profil").click();
    await page.getByLabel("Rodinný turnaj").click();
    const dialog = page.locator("dialog");
    await dialog.getByRole("button", { name: String(players), exact: true }).click();
    const names =
      players === 2
        ? ["Piškvorky", "Čtyři v řadě", "Uhni překážce"]
        : ["Hadí louka", "Bleskový signál", "Uhni překážce"];
    for (const name of names) await dialog.getByLabel(name, { exact: true }).check();
    await dialog.getByText(/Připravit turnaj/).click();
    for (const [i, name] of names.entries()) {
      await dialog.getByRole("button", { name, exact: true }).click();
      await page.locator(".countdown").waitFor({ state: "hidden" });
      if (i !== 2 && players === 2) {
        const seq = i === 0 ? [0, 10, 1, 11, 2, 12, 3, 13, 4] : [0, 1, 0, 1, 0, 1, 0];
        for (const k of seq) {
          await page.locator(".board button").nth(k).click();
          await page.getByText("Potvrdit tah").click();
        }
      } else if (name === "Bleskový signál") {
        for (let k = 0; k < 5; k++) {
          await expect(page.getByText(new RegExp(`Kolo ${k + 1}/5`))).toBeVisible();
          for (const key of ["a", "f", "j", "l"]) await page.keyboard.press(key);
        }
      }
      await expect(dialog.getByRole("heading", { name: "Rodinný turnaj" })).toBeVisible({ timeout: 15000 });
    }
    await expect(dialog.getByText("Konečné pořadí")).toBeVisible();
    const scores = await dialog.locator("small").allTextContents();
    expect(scores.length).toBe(3);
    await page.reload();
    await page.getByLabel("Kdo hraje?").click();
    await page.getByText("Kočka 1", { exact: true }).click();
    await page.getByLabel("Rodinný turnaj").click();
    await expect(dialog.getByText("Konečné pořadí")).toBeVisible();
    expect(await dialog.locator("small").allTextContents()).toEqual(scores);
  });
