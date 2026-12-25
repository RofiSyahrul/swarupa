import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testMatch: '**/{packages,apps}/*/e2e/**/*.test.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // A retry hides an unstable test.
  retries: 0,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4521', trace: 'retain-on-failure' },
  // The built documentation site. `pnpm test:browser` builds it.
  webServer: { command: 'pnpm --filter swarupa-docs preview', url: 'http://localhost:4521' },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
  ],
});
