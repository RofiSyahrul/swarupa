/** Open the built site as #21 will serve it, and collect each error. */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test as base, expect, type Page } from '@playwright/test';

const HTML = /(?:^index)?\.html$/;
const assets = join(import.meta.dirname, '../.cloudflare/output/v1/workers/default/assets');

/** The address of each page in the build, and of the page that the Worker renders. */
export const PAGES = [
  ...readdirSync(assets, { recursive: true, encoding: 'utf8' })
    .filter((file) => HTML.test(file))
    .map((file) => `/${file.replaceAll('\\', '/').replace(HTML, '')}`),
  '/cities?city=an',
].sort();

export const PHONE = { width: 390, height: 844 };
export const DESKTOP = { width: 1440, height: 900 };

const POLICY = [
  // Firefox uses this one for the prefetch of a page.
  "default-src 'self'",
  "object-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "form-action 'self'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join('; ');

const isNotFoundPage = (url: string) => new URL(url).pathname === '/404';

export const test = base.extend<{ errors: string[] }>({
  // Each test fails if its page has an error, except when the test expects one and empties the list.
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(String(error)));
      page.on('console', (message) => {
        // Playwright causes this warning in Firefox, not the page.
        if (message.text().includes('debugger eval code')) return;
        if (isNotFoundPage(page.url())) return;
        if (['error', 'warning'].includes(message.type())) errors.push(message.text());
      });
      page.on('response', (response) => {
        if (response.status() >= 400 && !isNotFoundPage(response.url())) {
          errors.push(`${response.status()} ${response.url()}`);
        }
      });
      await page.route('**/*', async (route) => {
        if (route.request().resourceType() !== 'document') return route.continue();
        const response = await route.fetch({ maxRedirects: 0 });
        if (response.status() >= 300 && response.status() < 400) return route.continue();
        const headers = { ...response.headers(), 'content-security-policy': POLICY };
        return route.fulfill({ response, headers });
      });
      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

/** Opens a page, and waits until its components are ready. */
export async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForFunction(() => customElements.get('site-search') && document.fonts.ready);
}

/** Waits until the script of an example is ready. It comes after the scripts of the page. */
export async function waitForExample(page: Page, name: string) {
  await page.waitForFunction((tag) => customElements.get(tag) !== undefined, name);
}

export { expect };
