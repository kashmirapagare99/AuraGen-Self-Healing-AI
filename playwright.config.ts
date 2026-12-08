import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "**/*.e2e.ts",
  fullyParallel: false,
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3000",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    env: {
      NEXT_PUBLIC_AURAGEN_API_BASE_URL: process.env.NEXT_PUBLIC_AURAGEN_API_BASE_URL ??
        process.env.NEXT_PUBLIC_AURAGEN_ADAPTIVE_API_URL?.replace(/\/api\/adaptive-ui\/?$/, "") ??
        "http://127.0.0.1:4000",
    },
    timeout: 120_000,
  },
});
