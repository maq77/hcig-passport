import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "e2e-password-123";

async function login(page: Page) {
  await page.goto("/qr/");
  await page.locator("#tql-pw").fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "New partner" })).toBeVisible();
}

test.describe.serial("TMASI Partner QR", () => {
  test("login: wrong password, then the right one", async ({ page }) => {
    await page.goto("/qr/");
    await page.locator("#tql-pw").fill("not-the-password");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByText("Wrong password")).toBeVisible();
    await page.locator("#tql-pw").fill(PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("heading", { name: "New partner" })).toBeVisible();
  });

  test("generate P001, switch to website, downloads unlock", async ({ page }) => {
    await login(page);
    await page.getByLabel("Partner name").fill("Sample Hotel");
    await page.getByRole("button", { name: "Generate QR / link" }).click();
    await expect(page.getByTestId("link-path")).toHaveText("tmasi.net/p/P001", { timeout: 15_000 });
    await expect(page.getByRole("button", { name: "Show QR for Sample Hotel" })).toBeVisible();
    await page.getByText("tmasi.net website").click();
    await expect(page.getByTestId("link-path")).toHaveText("tmasi.net/p/P001/web", { timeout: 15_000 });
    await expect(page.getByRole("button", { name: "PNG", exact: true }).first()).toBeEnabled({ timeout: 15_000 });
    await expect(page.getByRole("button", { name: "SVG", exact: true }).first()).toBeEnabled();
  });

  test("cases: paste a REF, save, move to Treated, overview counts it", async ({ page }) => {
    await login(page);
    await page.getByRole("button", { name: "Cases" }).first().click();
    await page.getByLabel("Paste a WhatsApp message").fill("TMASI MEDICAL ASSISTANCE REQUEST\nREF: P001");
    await expect(page.getByText("Partner found: P001")).toBeVisible();
    await page.getByLabel("Client name").fill("Test Client");
    await page.getByRole("button", { name: "Save case" }).click();
    await expect(page.getByText(/Case TM-\d+ saved/)).toBeVisible();
    const stage = page.locator("select").first();
    await stage.selectOption("treated");
    await expect(page.getByText(/TM-\d+ moved to Treated/)).toBeVisible();
    await page.getByRole("button", { name: "Overview" }).first().click();
    const kpi = page.locator("p", { hasText: /^Recorded cases$/ }).locator("xpath=..");
    await expect(kpi.locator("p").nth(1)).toHaveText("1", { timeout: 10_000 });
  });

  for (const [w, h] of [[360, 780], [390, 844], [1280, 900]] as const) {
    test(`no console errors or sideways scroll at ${w}px`, async ({ page }) => {
      const errors: string[] = [];
      // The first "me" call answers 401 when nobody is logged in: that is the contract, not a bug.
      page.on("console", (m) => { if (m.type() === "error" && !/status of 401/.test(m.text())) errors.push(m.text()); });
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.setViewportSize({ width: w, height: h });
      await login(page);
      for (const tab of ["Generate", "Overview", "Cases", "Settings"]) {
        await page.getByRole("button", { name: tab, exact: true }).locator("visible=true").first().click();
        await page.waitForTimeout(400);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(over, `${tab} overflow`).toBeLessThanOrEqual(0);
      }
      await page.getByRole("button", { name: "Generate", exact: true }).locator("visible=true").first().click();
      await page.getByRole("button", { name: "Show QR for Sample Hotel" }).click();
      await page.waitForTimeout(1200);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      await page.getByRole("button", { name: "Print card" }).locator("visible=true").first().click();
      await page.waitForTimeout(400);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });
  }
});
