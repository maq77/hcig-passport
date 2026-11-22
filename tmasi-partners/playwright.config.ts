import { defineConfig } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { existsSync } from "node:fs";
import path from "node:path";

// Playwright 1.65 asks for chromium 1255; reuse the installed 1254 build instead of downloading one.
const local = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "ms-playwright", "chromium-1254", "chrome-win64", "chrome.exe") : "";
const executablePath = local && existsSync(local) ? local : undefined;

// One fresh data folder per run; workers inherit it through the environment.
const data = (process.env.TMASI_QR_DATA ??= mkdtempSync(path.join(tmpdir(), "tmasi-qr-e2e-")));

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: "http://127.0.0.1:3019", trace: "off", launchOptions: { executablePath } },
  webServer: {
    command: "node scripts/api.mjs",
    url: "http://127.0.0.1:3019/qr/",
    reuseExistingServer: false,
    timeout: 30_000,
    env: { TMASI_QR_DATA: data },
  },
});
