import { defineConfig, devices } from "@playwright/test";

const coverageEnabled = process.env.E2E_COVERAGE === "true";

const reporter = coverageEnabled
  ? [
      ["list"],
      [
        "monocart-reporter",
        {
          name: "Plantation Explorer E2E Coverage",
          outputFile: "./coverage/e2e/playwright-report.html",
          coverage: {
            outputDir: "./coverage/e2e/coverage",
            reports: ["v8", "lcovonly"],
            sourceFilter: (sourcePath) =>
              sourcePath.includes("/lib/") || sourcePath.includes("/demo/js/"),
          },
        },
      ],
    ]
  : "list";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter,
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
