import { expect, test } from "@playwright/test";

for (const [width, timezoneId] of [[320, "Pacific/Kiritimati"], [1280, "America/Los_Angeles"]]) {
  test.describe(timezoneId, () => {
    test.use({ viewport: { width, height: 760 }, timezoneId });

    test("local calendar dates, editing, monthly totals and navigation", async ({ page }) => {
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("console", message => {
        if (message.type() === "error") errors.push(message.text());
      });
      await page.clock.setFixedTime(new Date("2024-02-29T09:00:00Z"));
      await page.goto("/?lang=en");
      await page.getByRole("link", { name: "Emotion calendar" }).click();
      await expect(page).toHaveURL(/\/calendar/);
      const button = name => page.getByRole("button", { name, exact: true });
      const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      await expect(page.locator('[aria-current="date"]')).toHaveText("29");
      expect(await fits()).toBe(true);
      await button("February 29, 2024").click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      await expect(button("Save")).toBeDisabled();
      await button("Calm").click();
      await dialog.locator("textarea").fill("Evening walk");
      await button("Save").click();
      await page.reload();
      await button("February 29, 2024, Calm").click();
      await expect(dialog.locator("textarea")).toHaveValue("Evening walk");
      await button("Joy").click();
      await dialog.locator("textarea").fill("Morning walk");
      await button("Save").click();
      await expect(page.locator("dl")).toContainText("1 / 29");
      await expect(page.locator("dl")).toContainText("Joy");
      await button("Next month").click();
      await expect(page.locator("dl")).toContainText("0 / 31");
      await expect(button("March 31, 2024")).toBeVisible();
      await button("Previous month").click();
      await button("Previous month").click();
      await button("Previous month").click();
      await expect(button("December 31, 2023")).toBeVisible();
      await button("Today").click();
      await button("February 29, 2024, Joy").click();
      await expect(dialog.locator("textarea")).toHaveValue("Morning walk");
      page.once("dialog", confirmation => confirmation.accept());
      await button("Delete entry").click();
      await page.reload();
      await expect(button("February 29, 2024")).toBeVisible();
      await expect(page.locator("dl")).toContainText("0 / 29");
      await page.locator("main a").first().click();
      await expect(page.getByRole("link", { name: "Emotion calendar" })).toBeVisible();
      expect(errors).toEqual([]);
    });
  });
}
