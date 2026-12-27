import { expect, test } from "@playwright/test";

test("installed app serves routes and garden assets offline", async ({ page, context }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise(resolve => navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }));
    }
  });
  await context.setOffline(true);
  for (const path of ["/", "/test", "/tracker", "/calendar", "/garden"]) {
    const response = await page.goto(path);
    expect(response.ok()).toBe(true);
    await expect(page.locator("#root")).not.toBeEmpty();
  }
  for (const name of ["garden-base", "objects-spritesheet", "plants-spritesheet"]) {
    const loaded = await page.evaluate(name => new Promise(resolve => {
      const image = new Image();
      image.onload = () => resolve(image.naturalWidth > 0);
      image.onerror = () => resolve(false);
      image.src = "/garden/" + name + ".png";
    }), name);
    expect(loaded).toBe(true);
  }
  expect(errors).toEqual([]);
});
