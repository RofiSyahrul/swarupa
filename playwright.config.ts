import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testMatch: ['**/{packages,apps}/*/e2e/**/*.test.ts', '**/tests/htmx-and-turbo/*.test.ts'],
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // A retry hides an unstable test.
  retries: 0,
  // More workers give false failures on a busy computer, and are not faster in CI.
  workers: 2,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4521', trace: 'retain-on-failure' },
  // The built documentation site. `pnpm test:browser` builds it. `pnpm test:affected` sets the variable
  // when it runs only tests of the library, which do not open the site.
  webServer: process.env.WITHOUT_SITE
    ? undefined
    : { command: 'pnpm --filter swarupa-docs preview', url: 'http://localhost:4521' },
  projects: [
    { name: 'chromium', grepInvert: /@not-chromium/, use: devices['Desktop Chrome'] },
    { name: 'firefox', grepInvert: /@chromium-only/, use: devices['Desktop Firefox'] },
    { name: 'webkit', grepInvert: /@chromium-only/, use: devices['Desktop Safari'] },
  ],
});
