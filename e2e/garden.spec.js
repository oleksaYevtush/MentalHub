import { test, expect } from "@playwright/test";

test("garden introduction stays centered across viewport sizes and rotations", async ({ page }) => {
  await page.goto("/garden?lang=uk");
  const panel = page.getByRole("dialog");
  await expect(panel).toBeVisible();
  await panel.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
  for (const [width, height] of [
    [726, 703], [320, 480], [360, 800], [390, 844], [430, 932], [568, 320],
    [667, 375], [699, 900], [700, 900], [701, 900], [768, 1024], [844, 390],
    [1024, 768], [1280, 720], [1440, 900], [1920, 1080], [2560, 1440],
  ]) {
    await page.setViewportSize({ width, height });
    const box = await panel.boundingBox();
    const size = `${width}×${height}`;
    expect(Math.abs(box.x + box.width / 2 - width / 2), size).toBeLessThanOrEqual(1);
    expect(Math.abs(box.y + box.height / 2 - height / 2), size).toBeLessThanOrEqual(1);
    expect(box.x, size).toBeGreaterThan(0);
    expect(box.y, size).toBeGreaterThan(0);
    expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth), size).toBe(true);
  }
});

test("garden lifecycle and private demo isolation", async ({ page }) => {
  await page.goto("/?lang=en");
  await page.getByText("Explore Emotional Garden").click();
  await expect(page).toHaveURL(/garden.*lang=en/);
  await page.getByText("Plant your first memory").click();
  const panel = page.getByRole("dialog");
  await panel.locator("button").nth(2).click();
  await panel.locator("textarea").fill("Afternoon walk");
  await panel.locator("select").first().selectOption("joy");
  await expect(panel.locator("select").last()).toHaveValue("sunflower");
  await panel.getByText("Plant this memory").click();
  const plant = page.locator(".bloom");
  await expect(plant).toHaveCount(1);
  await page.reload();
  await plant.click();
  await expect(panel).toContainText("Afternoon walk");
  await panel.getByText("Edit", { exact: true }).click();
  await panel.locator("textarea").fill("Quiet afternoon");
  await panel.locator("select").last().selectOption("rose");
  await panel.getByText("Save", { exact: true }).click();
  await expect(plant).toHaveAttribute("aria-label", "Rose");
  await page.getByText("Rain", { exact: true }).click();
  await page.locator(".kitty").click();
  await expect(page.locator(".happy")).toBeVisible();
  const snapshot = () => page.evaluate(() => localStorage.getItem("mood-storage"));
  const data = await snapshot();
  await page.getByText("Explore demo garden").click();
  await expect(plant).toHaveCount(12);
  await plant.first().click();
  page.on("dialog", (d) => d.accept());
  await panel.getByText("Delete entry and plant").click();
  await expect(plant).toHaveCount(11);
  expect(await snapshot()).toBe(data);
  await page.locator(".banner a").click();
  await page.locator("header a").click();
  await page.getByText("Explore Emotional Garden").click();
  await expect(plant).toHaveCount(1);
  await plant.focus();
  await page.keyboard.press("Enter");
  await panel.getByText("Remove plant only").click();
  await expect(plant).toHaveCount(0);
  await page.locator("nav").getByText("Journal").click();
  await panel.getByText(/Quiet afternoon/).click();
  await panel.getByText("Delete entry and plant").click();
  await expect.poll(snapshot).toBeNull();
});

test("tracker link and reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tracker?lang=en");
  await page.locator("main button").first().click();
  await page.locator("textarea").fill("A quiet evening");
  await page.getByText("Save", { exact: true }).click();
  await page.getByText("Plant this memory").click();
  await expect(page.locator("textarea")).toHaveValue("A quiet evening");
  await page.locator("dialog").getByText("Plant this memory").click();
  await expect(page.locator(".still .bloom")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".bloom")).toHaveCount(1);
});

test("historical entries are planted once, only after confirmation", async ({ page }) => {
  await page.goto("/?lang=en");
  await page.evaluate(() =>
    localStorage.setItem(
      "mood-storage",
      JSON.stringify({
        version: 0,
        state: { entries: [{ mood: 2, date: "2026-01-01", note: "Archive" }] },
      }),
    ),
  );
  await page.goto("/garden?lang=en");
  await expect(page.locator(".bloom")).toHaveCount(0);
  page.once("dialog", (d) => d.accept());
  await page.getByText("Plant past entries").click();
  await page.reload();
  await expect(page.locator(".bloom")).toHaveCount(1);
  await page.locator(".bloom").click();
  await expect(page.getByRole("dialog")).toContainText("Archive");
});

test("small screens, settings and no unsolicited model download", async ({ page }) => {
  const downloads = [];
  page.on("request", (r) => {
    if (/huggingface|emotion.worker|\.wasm/.test(r.url())) downloads.push(r.url());
  });
  await page.goto("/garden?lang=en&demo=true");
  await page.locator("header select").selectOption("de");
  await page.locator(".options button").click();
  await page.locator(".controls button").last().click();
  for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
  await expect(page.locator("h1")).toHaveText("Emotionsgarten");
  expect(downloads).toEqual([]);
});

test.describe("worker failure", () => {
test.use({ serviceWorkers: "block" });
test("model failure leaves offline manual planting available", async ({ page, context }) => {
  await page.route("**/emotion.worker*.js", (route) => route.abort());
  await page.goto("/garden?lang=en");
  await page.locator(".actions .mainAction").click();
  const panel = page.getByRole("dialog");
  await panel.locator("textarea").fill("A long walk by the river");
  await panel.locator("button").nth(2).click();
  page.once("dialog", (d) => d.accept());
  await panel.getByText("Suggest feelings").click();
  await expect(panel.getByRole("status")).toContainText("Unavailable");
  await context.setOffline(true);
  await panel.locator("select").last().selectOption("rose");
  await panel.getByText("Plant this memory").click();
  await expect(page.locator(".bloom")).toHaveAttribute("aria-label", "Rose");
});
});
