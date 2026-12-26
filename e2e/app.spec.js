import { expect, test } from "@playwright/test";

test("each question requires its own selection", async ({ page }) => {
  await page.goto("/test?lang=en");
  const buttons = page.locator("main button");
  for (let i = 0; i < 10; i++) {
    await expect(buttons.last()).toBeDisabled();
    await buttons.nth(4).click();
    await buttons.last().click();
  }
  await expect(page.locator("main input")).toHaveCount(0);
  await expect(page.locator("main")).toContainText(/high/i);
});

test("notes survive reload and deletion requires confirmation", async ({ page }) => {
  await page.goto("/tracker?lang=en");
  await page.locator("main button").first().click();
  await page.locator("textarea").fill("sample note");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.reload();
  await expect(page.getByText("sample note")).toBeVisible();
  await expect(page.locator(".recharts-surface").first()).toBeVisible();
  const clear = page.getByRole("button", { name: "Clear history" });
  page.once("dialog", dialog => dialog.dismiss());
  await clear.click();
  await expect(page.getByText("sample note")).toBeVisible();
  page.once("dialog", dialog => dialog.accept());
  await clear.click();
  await expect(clear).toHaveCount(0);
});

test("dialog restores focus and breathing advances", async ({ page }) => {
  await page.goto("/?lang=en");
  const trigger = page.locator("#symptoms-section button").first();
  await trigger.click();
  await expect(page.getByRole("dialog")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  const section = page.locator("#breathing-section");
  // Observe the one-second phase boundary without depending on polling speed.
  await page.clock.install({ time: new Date("2026-01-01T12:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T12:00:01Z"));
  await section.getByText("Start practice").click();
  await expect(section.getByText("4s", { exact: true })).toBeVisible();
  await page.clock.runFor(4000);
  await expect(section.getByText("Hold breath", { exact: true })).toBeVisible();
  await expect(section.getByText("7s", { exact: true })).toBeVisible({ timeout: 7000 });
  await section.getByText("Stop practice").click();
  await expect(section.getByText("Start practice")).toBeVisible();
});

test("mobile view, locale persistence and invalid routes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?lang=pl");
  await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  await expect(page.locator("a button")).toHaveCount(0);
  await page.goto("/missing");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  await expect(page.locator("#breathing-section")).toBeAttached();
});

test("malformed history keeps the usable entries", async ({ page }) => {
  await page.addInitScript(() => {
    const entries = [null, { date: "2026-01-01", mood: 3, note: "old note" }];
    localStorage.setItem("mood-storage", JSON.stringify({ state: { entries }, version: 0 }));
  });
  await page.goto("/tracker?lang=en");
  await expect(page.getByText("old note")).toBeVisible();
  await expect(page.getByRole("alert")).toBeVisible();
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: /Keep only/ }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByText("old note")).toBeVisible();
});

test("failed save keeps the draft and shows an error", async ({ page }) => {
  await page.addInitScript(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "mood-storage") throw new DOMException("Storage full", "QuotaExceededError");
      write.call(this, key, value);
    };
  });
  await page.goto("/tracker?lang=en");
  await page.locator("main button").first().click();
  await page.locator("textarea").fill("unsaved note");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator("textarea")).toHaveValue("unsaved note");
  await expect(page.getByRole("alert")).toHaveText("Changes could not be saved.");
});

test("smooth scrolling respects motion preferences and section links", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/?lang=en");
  const root = page.locator("html");
  await expect(root).toHaveClass(/\blenis\b/);
  await page.mouse.wheel(0, 500);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(450);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(root).not.toHaveClass(/\blenis\b/);
  await page.locator('footer a[href*="#breathing-section"]').click();
  await expect(page.locator("#breathing-section")).toBeInViewport();
});
