import { defineConfig, devices } from '@playwright/test';

export default defineConfig<{ isOldBrowser: boolean }>({
  testDir: 'copy/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // A retry hides an unstable test.
  retries: 0,
  reporter: 'list',
  outputDir: '../../test-results/old-browsers',
  use: { isOldBrowser: true, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
});
