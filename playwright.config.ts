import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright configuration for Zaid's Store E2E tests.
 *
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: "./tests/e2e",

  /* Fail the build on CI if test.only is left in the source code. */
  forbidOnly: !!process.env.CI,

  /* Retry failed tests once on CI to reduce flakiness. */
  retries: process.env.CI ? 1 : 0,

  /* Use a single worker on CI, two locally for speed. */
  workers: process.env.CI ? 1 : 2,

  /* Reporter: list for local, HTML for CI artefacts. */
  reporter: process.env.CI ? "html" : "list",

  /* Global timeout per test: 30 seconds. */
  timeout: 30_000,

  /* Shared settings for all projects. */
  use: {
    baseURL: "http://localhost:3000",

    /* Capture a trace on first retry so CI failures are debuggable. */
    trace: "on-first-retry",

    /* Take a screenshot only when a test fails. */
    screenshot: "only-on-failure",
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],

  /**
   * Start the Next.js dev server before running tests.
   * If you already have the server running, set the environment variable
   * `SKIP_WEBSERVER=1` to skip this step.
   */
  ...(process.env.SKIP_WEBSERVER
    ? {}
    : {
        webServer: {
          command: "npm run dev",
          url: "http://localhost:3000",
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
        },
      }),
});
