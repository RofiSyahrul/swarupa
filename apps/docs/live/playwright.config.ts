/** The check after a deploy. `SITE_URL` and `SITE_PREVIEW` are the variables of the build. */
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  fullyParallel: true,
  retries: 0,
  // Cloudflare needs some time to show a new version at each location.
  timeout: 120_000,
  reporter: 'list',
  outputDir: '../../../test-results/live',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: process.env.SITE_URL,
    trace: 'retain-on-failure',
  },
});
