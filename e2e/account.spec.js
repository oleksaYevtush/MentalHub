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
  test.setTimeout(60000);
  const user = { id: "5785f82b-96dd-4c73-806a-fde123cfbd9d", email: "reader@example.org" };
  const records = [];
  const events = [];
  let owner = false;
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
    if (url.pathname.endsWith("/rpc/site_activity_summary")) {
      return route.fulfill({ json: owner ? [{ month: "2026-12", kind: "journal", total: 17 }] : null });
    }
    if (url.pathname.endsWith("/activity_events")) {
      if (request.method() === "POST") {
        events.push(request.postDataJSON());
        return route.fulfill({ status: 201 });
      }
      expect(url.searchParams.get("user_id")).toBe("eq." + user.id);
      if (request.method() === "DELETE") {
        events.length = 0;
        return route.fulfill({ status: 204 });
      }
      return route.fulfill({ json: events.map((event, id) => ({
        id, kind: event.kind, recorded_at: "2026-12-12T10:00:00Z",
      })).reverse() });
    }
    if (url.pathname.endsWith("/personal_sync")) return route.fulfill({ json: [] });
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
  const tracking = page.getByRole("checkbox", { name: "Record activity from this device" });
  await expect(tracking).not.toBeChecked();
  await expect(page.getByText("New actions appear here", { exact: false })).toBeVisible();
  await expect(page.locator("summary").filter({ hasText: /^Site statistics$/ })).toHaveCount(0);
  await tracking.check();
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
  await expect.poll(() => events).toEqual([
    { user_id: user.id, kind: "journal" },
    { user_id: user.id, kind: "stress" },
  ]);
  await page.goto("/garden?lang=en");
  await page.getByText("Plant your first memory").click();
  const panel = page.getByRole("dialog");
  await panel.locator("button").nth(2).click();
  await panel.locator("textarea").fill("Quiet walk");
  await panel.getByText("Plant this memory").click();
  await expect.poll(() => events.at(-1)).toEqual({ user_id: user.id, kind: "garden" });
  await page.goto("/?lang=en");
  const section = page.locator("#breathing-section");
  await page.clock.install();
  await section.getByText("Start practice").click();
  await page.clock.runFor(3000);
  await section.getByText("Stop practice").click();
  expect(events).toHaveLength(3);
  await section.getByText("Start practice").click();
  await page.clock.runFor(20000);
  await expect.poll(() => events.at(-1)).toEqual({ user_id: user.id, kind: "breathing" });
  await page.clock.runFor(20000);
  await section.getByText("Stop practice").click();
  expect(events).toHaveLength(4);
  owner = true;
  await profile.click();
  await expect(page.getByText("Test completed")).toBeVisible();
  await page.locator("summary").filter({ hasText: /^Site statistics$/ }).click();
  await expect(page.getByText("17", { exact: true })).toBeVisible();
  page.once("dialog", d => d.accept());
  const local = page.getByLabel(/Include test, journal/);
  await expect(local).not.toBeChecked();
  await local.check();
  const pending = page.waitForEvent("download", { timeout: 15000 });
  await page.getByRole("button", { name: "Download PDF" }).click();
  const report = await pending;
  expect(report.suggestedFilename()).toMatch(/^MentalHub-.*[.]pdf$/);
  expect(await report.failure()).toBeNull();
  await report.saveAs(test.info().outputPath("report.pdf"));
  await page.getByText("Clear activity history").click();
  await expect.poll(() => events.length).toBe(0);
  await expect(page.getByText("A quiet afternoon")).toBeVisible();
  page.once("dialog", d => d.accept());
  await page.getByText("Delete copy").last().click();
  await expect(page.getByText("Delete copy")).toHaveCount(1);
  await page.getByText("Sign out").click();
  await expect(signIn).toBeVisible();
  await expect(save).toHaveCount(0);
});

test("private sync across two devices, conflict recovery and logout", async ({ page, browser }) => {
  test.setTimeout(60000);
  const user = { id: "7637e3cc-ff2a-4e29-a410-d2453fa47f35", email: "reader@example.org" };
  const baseURL = "http://127.0.0.1:4174";
  let row;
  let offline = false;
  const profile = tab => tab.getByRole("button", { name: "My space" });
  async function connect(tab, include) {
    await tab.route(endpoint + "/**", route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.pathname.endsWith("/authorize"))
        return route.fulfill({ status: 302, headers: { location: baseURL + "/?code=sample" } });
      if (url.pathname.endsWith("/token")) return route.fulfill({ json: {
        access_token: "fixture", refresh_token: "fixture", expires_in: 3600, token_type: "bearer", user,
      } });
      if (url.pathname.endsWith("/logout")) return route.fulfill({ status: 204 });
      if (!url.pathname.endsWith("/personal_sync")) return route.fulfill({ json: [] });
      if (request.method() === "POST") {
        row = request.postDataJSON();
        expect(row.user_id).toBe(user.id);
        return route.fulfill({ status: 201 });
      }
      expect(url.searchParams.get("user_id")).toBe("eq." + user.id);
      if (offline) return route.fulfill({ status: 403, json: { message: "Unavailable" } });
      if (request.method() === "PATCH") {
        expect(url.searchParams.get("revision")).toBe("eq." + row.revision);
        row = { ...row, ...request.postDataJSON() };
        return route.fulfill({ json: { revision: row.revision } });
      }
      return route.fulfill({ json: row ? [row] : [] });
    });
    await tab.goto("/?lang=en");
    if (include) await tab.evaluate(() => {
      const plant = { slot: 2, created: "2024-01-02", species: "rose" };
      const entry = { id: "memory", date: plant.created, mood: 4, rawNote: "Rose memory", tagKeys: [], plant };
      localStorage.setItem("mood-storage", JSON.stringify({ version: 1, state: { entries: [entry] } }));
    });
    await tab.getByRole("button", { name: "Sign in", exact: true }).click();
    await tab.getByText("Continue with Google").click();
    await profile(tab).click();
    if (include) await tab.getByLabel(/Include browser records/).check();
    await tab.getByText("Enable sync").click();
    // The button also loses its label while the initial sync is still in flight.
    await tab.waitForFunction(id => localStorage.getItem("mentalhub.sync." + id) !== null, user.id);
    await tab.goto("/calendar?lang=en");
    await expect(profile(tab)).toBeVisible();
  }
  async function save(tab, mood) {
    await tab.locator('[aria-current="date"]').click();
    await tab.getByRole("dialog").getByText(mood, { exact: true }).click();
    await tab.getByRole("button", { name: "Save", exact: true }).click();
  }
  const second = await browser.newPage({ baseURL });
  try {
    await connect(page, true);
    expect(row.payload["mood-storage"]).toContain("Rose memory");
    offline = true;
    await save(page, "Joy");
    await profile(page).click();
    await expect(page.getByText("Changes not yet synced")).toBeVisible();
    await expect(page.getByRole("button", { name: "Download PDF" })).toBeDisabled();
    await page.reload();
    await expect(page.locator('[aria-current="date"]')).toHaveAccessibleName(/Joy/);
    await profile(page).click();
    await expect(page.getByText("Changes not yet synced")).toBeVisible();
    offline = false;
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await expect(page.getByText("Synced", { exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect.poll(() => JSON.stringify(row.payload)).toContain("joy");
    await connect(second, false);
    await expect(second.locator('[aria-current="date"]')).toHaveAccessibleName(/Joy/);
    await second.goto("/tracker?lang=en");
    await expect(second.getByText("Rose memory", { exact: false }).first()).toBeVisible();
    await second.goto("/calendar?lang=en");
    await save(second, "Calm");
    await expect.poll(() => JSON.stringify(row.payload)).toContain("calm");
    await save(page, "Anger");
    await profile(page).click();
    await expect(page.getByText("Keep cloud version")).toBeVisible();
    page.once("dialog", d => d.accept());
    await page.getByText("Keep cloud version").click();
    await expect(page.locator('[aria-current="date"]')).toHaveAccessibleName(/Calm/);
    await page.getByText("Sign out").click();
    await expect(page.locator('[aria-current="date"]')).not.toHaveAccessibleName(/Calm/);
    await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeVisible();
  } finally {
    await second.close();
  }
});
