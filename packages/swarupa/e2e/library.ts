/** For the tests: `open()` shows HTML in a page that has the library as the global `swarupa`. */
import { join } from 'node:path';
import { test as base, expect } from '@playwright/test';

declare global {
  var swarupa: typeof import('../src/index.ts');
}

export const ORIGIN = 'http://swarupa.test';
const END = 'The end of the test';
export const library = join(import.meta.dirname, '..', 'dist', 'swarupa.min.js');

export const documentOf = (html: string) => `<!doctype html>
<html lang="en">
<title>Test</title>
<script type="module">
  import * as swarupa from '/swarupa.min.js';
  globalThis.swarupa = swarupa;
</script>
${html}`;

interface Fixtures {
  /** True in `tests/old-browsers/`. An old browser does not have each function that a test needs. */
  isOldBrowser: boolean;
  /**
   * Open a page with `html`, as the server sends it, and with more response headers. Another tab of
   * the test can open its address too.
   */
  open(html: string, headers?: Record<string, string>): Promise<void>;
  /** A test also fails when its page has an error, or when the library reports one. */
  noErrors: undefined;
}

export const test = base.extend<Fixtures>({
  isOldBrowser: [false, { option: true }],
  open: ({ page, context }, use) =>
    use(async (html, headers) => {
      await context.route(`${ORIGIN}/`, (route) =>
        route.fulfill({ contentType: 'text/html', headers, body: documentOf(html) }),
      );
      await context.route(`${ORIGIN}/swarupa.min.js`, (route) => route.fulfill({ path: library }));
      await page.goto(`${ORIGIN}/`);
    }),
  noErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await use(undefined);
      // Firefox reports an error late. All earlier errors come before this one.
      const last = page.waitForEvent('pageerror', (error) => error.message.includes(END));
      await page.evaluate((message) => {
        setTimeout(() => {
          throw new Error(message);
        });
      }, END);
      await last;
      expect(errors.filter((message) => !message.includes(END))).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
