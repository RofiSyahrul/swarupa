/** For the tests: `visit()` opens a page with Swarupa and htmx or Turbo, and gives the answers of the server. */
import { fileURLToPath } from 'node:url';
import { test as base, documentOf, expect, library } from '../../packages/swarupa/e2e/library.ts';

declare global {
  /** Only the functions that the tests call. */
  var htmx: { process(element: Element): void };
  var Turbo: {
    renderStreamMessage(message: string): void;
    visit(url: string, options: { action: 'replace' }): void;
  };
}

const ORIGIN = 'http://swarupa.test';

const pathOf = (file: string) => fileURLToPath(import.meta.resolve(file));
export const HTMX = {
  'htmx 2': pathOf('htmx.org/dist/htmx.min.js'),
  'htmx 4': pathOf('htmx-4/dist/htmx.min.js'),
};
export const TURBO = pathOf('@hotwired/turbo/dist/turbo.es2017-umd.js');

/** A full page. The browser puts `head` in its `<head>`. */
export const pageOf = (html: string, head = '') =>
  documentOf(`<script src="/other-library.js"></script>${head}<main>${html}</main>`);

interface Fixtures {
  /** Open `/`. `answers` has the HTML of each address, and the code of an address with `.js`. */
  visit(otherLibrary: string, answers: Record<string, string>): Promise<void>;
}

export const test = base.extend<Fixtures>({
  visit: ({ page, context }, use) =>
    use(async (otherLibrary, answers) => {
      const files: Record<string, string> = {
        '/swarupa.min.js': library,
        '/other-library.js': otherLibrary,
      };
      await context.route(`${ORIGIN}/**`, (route) => {
        const { pathname } = new URL(route.request().url());
        const path = files[pathname];
        if (path) return route.fulfill({ path });
        const body = answers[pathname];
        if (body === undefined) return route.fulfill({ status: 404 });
        const contentType = pathname.endsWith('.js') ? 'text/javascript' : 'text/html';
        return route.fulfill({ contentType, body });
      });
      await page.goto(`${ORIGIN}/`);
    }),
});

export { expect };
