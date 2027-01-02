import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
async function profile(page: Page, name: string) {
  await page.getByLabel("Kdo hraje?").click();
  await page.getByPlaceholder("Přezdívka (nepovinná)").fill(name);
  await page.getByText("Vytvořit profil").click();
}
async function parents(page: Page) {
  await page.getByLabel("Nastavení").click();
  await page.getByText("Pro rodiče").click();
  await page.locator("input[type=password]").fill("7438");
  page.once("dialog", (d) => d.accept("7438"));
  await page.getByText("Uložit PIN").click();
  await expect(page.getByText("Povolené hry")).toBeVisible();
}
test("isolated favorites, parental block and backup copy", async ({ page }) => {
  await page.goto("/");
  await profile(page, "Rys");
  await page.locator(".heart").first().click();
  await profile(page, "Lev");
  await expect(page.locator(".heart").first()).toHaveAttribute("aria-pressed", "false");
  await page.getByLabel("Kdo hraje?").click();
  await page.getByText("Rys", { exact: true }).click();
  await expect(page.locator(".heart").first()).toHaveAttribute("aria-pressed", "true");
  await parents(page);
  await page.getByLabel("Zahrada tvarů", { exact: true }).uncheck();
  const file = page.waitForEvent("download");
  await page.getByText(/Zálohovat/).click();
  const path = await (await file).path();
  const json = readFileSync(path, "utf8");
  expect(json).not.toContain("pin");
  expect(JSON.parse(json).profile.fav).toEqual(["G01"]);
  await page
    .locator("input[type=file]")
    .setInputFiles({ name: "bad.json", mimeType: "application/json", buffer: Buffer.from('{"v":99}') });
  await expect(page.getByRole("alert")).toBeVisible();
  await page
    .locator("input[type=file]")
    .setInputFiles({ name: "ok.json", mimeType: "application/json", buffer: Buffer.from(json) });
  await page.getByText("Vytvořit kopii").click();
  await expect(page.locator(".game").getByText("Zahrada tvarů")).toHaveCount(0);
  await page.getByLabel("Kdo hraje?").click();
  await expect(page.locator("dialog").getByText("Rys", { exact: true })).toHaveCount(2);
});
test("minute limit pauses play and allows an extension", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await parents(page);
  await page.getByRole("spinbutton").fill("1");
  await page.getByLabel("Zavřít").click();
  await page.locator(".game").first().click();
  await page.getByRole("button", { name: "Hrát", exact: true }).click();
  await page.clock.runFor(61000);
  await expect(page.getByText("Čas na přestávku", { exact: true })).toBeVisible();
  await page.getByText("Pro rodiče").click();
  await page.locator("input[type=password]").fill("7438");
  await page.getByText("Odemknout").click();
  await page.getByText(/\+10 min/).click();
  await page.getByLabel("Zavřít").click();
  await page.getByText("Pokračovat", { exact: true }).click();
  await expect(page.locator(".board")).toBeVisible();
});
test("minute limit pauses live action and cup without giving points", async ({ page }) => {
  test.setTimeout(80000);
  await page.clock.install();
  await page.goto("/");
  await parents(page);
  await page.getByRole("spinbutton").fill("1");
  await page.getByLabel("Zavřít").click();
  await page.locator(".game").first().click();
  await page.getByRole("button", { name: "Hrát", exact: true }).click();
  await page.clock.runFor(54000);
  await page.getByLabel("Pauza").click();
  await page.getByRole("button", { name: "Domů", exact: true }).click();
  await page.getByLabel("Rodinný turnaj").click();
  const dialog = page.locator("dialog");
  for (const name of ["Polární hokej", "Pexeso", "Bleskový signál"])
    await dialog.getByLabel(name, { exact: true }).check();
  await dialog.getByText(/Připravit turnaj/).click();
  await dialog.getByRole("button", { name: "Polární hokej", exact: true }).click();
  await page.locator(".countdown").waitFor({ state: "hidden" });
  await page.clock.runFor(7000);
  await expect(page.getByText("Čas na přestávku", { exact: true })).toBeVisible();
  const state = await page.locator(".ice").innerHTML();
  await page.clock.runFor(6000);
  expect(await page.locator(".ice").innerHTML()).toEqual(state);
  await page.getByRole("button", { name: "Domů", exact: true }).tap();
  await expect(dialog.getByText("Disciplína 1 / 3")).toBeVisible();
});
test("a private card hides after focus loss and leaves no game in the profile", async ({ page }) => {
  await page.goto("/");
  await profile(page, "Muzeum");
  await page.locator(".game").getByText("Záhada v muzeu").tap();
  await page.getByRole("button", { name: "Hrát", exact: true }).tap();
  const card = page.locator(".secretCard");
  await card.focus();
  await page.keyboard.down("Space");
  await expect(card).not.toContainText("Podrž");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.keyboard.up("Space");
  await page.getByRole("button", { name: "Pokračovat", exact: true }).tap();
  await expect(card).toContainText("Podrž");
  await card.tap();
  await expect(page.getByText("Předat", { exact: true })).toBeDisabled();
  await card.focus();
  await page.keyboard.down("Space");
  await page.waitForTimeout(500);
  await page.keyboard.up("Space");
  await page.getByText("Předat", { exact: true }).tap();
  await page.getByLabel("Pauza").tap();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Domů", exact: true }).tap();
  await page.reload();
  await page.getByLabel("Kdo hraje?").click();
  await page.getByText("Muzeum", { exact: true }).click();
  await expect(page.locator(".continue")).toHaveCount(0);
  const snapshot = await page.evaluate(async () => {
    return new Promise<string>((resolve) => {
      const req = indexedDB.open("milion-kocek");
      req.onsuccess = () => {
        const read = req.result.transaction("local").objectStore("local").get("data");
        read.onsuccess = () => {
          resolve(JSON.stringify(read.result));
          req.result.close();
        };
      };
    });
  });
  expect(snapshot).not.toMatch(/G54|secret|votes|spy/);
});
