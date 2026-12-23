import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: "line",
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "api",
      testMatch: "**/api/**/*.spec.ts",
      use: {
        baseURL: "http://localhost:3000",
        extraHTTPHeaders: {
          Origin: "http://localhost:3000",
        },
      },
    },
    {
      name: "desktop",
      testMatch: "**/desktop.spec.ts",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "live-sync",
      testMatch: "**/live-sync.spec.ts",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile",
      testMatch: "**/mobile.spec.ts",
      use: {
        ...devices["iPhone 13"],
        browserName: "chromium",
      },
    },
  ],
  webServer: {
    command: "npm run start",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
