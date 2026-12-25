import { chromium } from "@playwright/test";
import { preview } from "vite";

const server = await preview({ preview: { host: "127.0.0.1", port: 4188, strictPort: true } });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
try {
  const page = await browser.newPage();
  await page.addInitScript(() => localStorage.removeItem("garden.visited"));
  page.on("dialog", (dialog) => dialog.accept());
  for (const [locale, example] of Object.entries({
    en: "I feel proud of finishing my first novel",
    uk: "Я рада, що нарешті закінчила роботу",
    de: "Ich bin sehr müde nach der Arbeit",
    pl: "Cieszę się z naszego spotkania",
  })) {
    await page.goto("http://127.0.0.1:4188/garden?lang=" + locale);
    await page.locator(".actions .mainAction").click();
    await page.locator("textarea").fill(example);
    const run = page.locator(".pick button").first();
    const label = await run.textContent();
    await run.click();
    await page.waitForFunction(
      (name) => document.querySelector(".pick button")?.textContent === name,
      label,
      { timeout: 180000 },
    );
    const choices = await page.locator(".pick button").allTextContents();
    console.log(locale, choices.slice(2), await page.locator(".pick [role=status]").textContent());
  }
} finally {
  await browser.close();
  await server.close();
}
