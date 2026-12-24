import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testMatch: '**/{packages,apps}/*/e2e/**/*.test.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // A retry hides an unstable test.
  retries: 0,
  reporter: 'list',
  use: { trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
});
