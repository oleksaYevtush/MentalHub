import process from "node:process";
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  use: { channel: process.env.BROWSER_CHANNEL, baseURL: "http://127.0.0.1:4173" },
  globalSetup: "./e2e/preview.js",
});
