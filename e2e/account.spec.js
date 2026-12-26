import { test, expect } from "@playwright/test";
import { Buffer } from "node:buffer";
import { build, preview } from "vite";

const endpoint = "https://mentalhub-fixture.supabase.co";
let server;
test.beforeAll(async () => {
  const outDir = "test-results/account-build";
  await build({
    logLevel: "warn",
    build: { outDir, emptyOutDir: false },
    define: {
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(endpoint),
      "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify("sb_publishable_fixture"),
    },
  });
  server = await preview({
    build: { outDir },
    preview: { host: "127.0.0.1", port: 4174, strictPort: true },
  });
});
test.afterAll(async () => { await server?.close(); });
test.use({ baseURL: "http://127.0.0.1:4174" });

test("optional account, private copies and local sign-out", async ({ page }) => {
  const user = { id: "5785f82b-96dd-4c73-806a-fde123cfbd9d", email: "reader@example.org" };
  const records = [];
  let oauth;
  let file;
  await page.route(endpoint + "/**", async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname.endsWith("/authorize")) {
      oauth = url.searchParams;
      return route.fulfill({ status: 302, headers: { location: "http://127.0.0.1:4174/?code=sample" } });
    }
    if (url.pathname.endsWith("/token")) return route.fulfill({ json: {
      access_token: "fixture", refresh_token: "fixture", expires_in: 3600, token_type: "bearer", user,
    } });
    if (url.pathname.endsWith("/logout")) return route.fulfill({ status: 204 });
    if (url.pathname.includes("/object/list/")) return route.fulfill({ json: [] });
    if (url.pathname.endsWith("/avatar.jpg")) {
      file = request.postDataBuffer();
      return route.fulfill({ json: { Key: url.pathname } });
    }
    if (url.pathname.endsWith("/personal_records")) {
      if (request.method() === "POST") {
        records.push(request.postDataJSON());
        return route.fulfill({ status: 201 });
      }
      if (request.method() === "DELETE") return route.fulfill({ json: records.pop() });
      return route.fulfill({ json: records });
    }
    return route.abort();
  });
  await page.goto("/?lang=en");
  for (const width of [320, 390, 954, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(page.locator("header")).toBeVisible();
    expect(await page.locator("header").evaluate(h => h.scrollWidth <= h.clientWidth)).toBe(true);
  }
  const signIn = page.getByRole("button", { name: "Sign in", exact: true });
  await signIn.click();
  await page.getByText("Continue as guest").click();
  await signIn.click();
  await page.getByText("Continue with Google").click();
  const profile = page.getByRole("button", { name: "My space" });
  await expect(profile).toBeVisible();
  expect(oauth.get("provider")).toBe("google");
  expect(oauth.get("code_challenge_method")).toBe("s256");
  await expect(page).not.toHaveURL(/code=/);
  await profile.click();
  const input = page.locator('input[type="file"]');
  await input.setInputFiles({ name: "bad.txt", mimeType: "text/plain", buffer: Buffer.from("invalid") });
  await expect(page.getByRole("alert")).toBeVisible();
  expect(file).toBeUndefined();
  await input.setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: await page.screenshot() });
  await expect(profile.locator("img")).toBeVisible();
  expect(file.length).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await page.goto("/tracker?lang=en");
  await page.locator("main button").first().click();
  await page.locator("textarea").fill("A quiet afternoon");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const save = page.getByText("Save a copy to account");
  page.once("dialog", d => d.dismiss());
  await save.click();
  expect(records).toHaveLength(0);
  page.once("dialog", d => d.accept());
  await save.click();
  await expect(page.getByText("Copy saved")).toBeVisible();
  expect(records[0]).toMatchObject({ user_id: user.id, kind: "mood", note: "A quiet afternoon" });
  await page.goto("/test?lang=en");
  const buttons = page.locator("main button");
  for (let i = 0; i < 10; i++) {
    await buttons.nth(4).click();
    await buttons.last().click();
  }
  page.once("dialog", d => d.accept());
  await save.click();
  await expect(page.getByText("Copy saved")).toBeVisible();
  expect(records[1]).toMatchObject({ kind: "stress", value: 40 });
  expect(records[1]).not.toHaveProperty("answers");
  records[1].tags = [];
  await profile.click();
  await expect(page.getByText("A quiet afternoon")).toBeVisible();
  page.once("dialog", d => d.accept());
  await page.getByText("Delete copy").last().click();
  await expect(page.getByText("Delete copy")).toHaveCount(1);
  await page.getByText("Sign out").click();
  await expect(signIn).toBeVisible();
  await expect(save).toHaveCount(0);
});
