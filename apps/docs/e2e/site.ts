/** Open the built site, and collect each error. */
import { globSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { OWN_PAGES as OWN_PAGE_LIST } from '../src/lib/own-pages.ts';
import { PAGE_TYPES } from './page-types.ts';

const HTML = /(?:^index)?\.html$/;
/** The folder with the static files of the build. */
export const ASSETS = join(import.meta.dirname, '../.cloudflare/output/v1/workers/default/assets');

/** The address of each page in the build, and of the pages that the Worker renders. */
export const PAGES = [
  ...readdirSync(ASSETS, { recursive: true, encoding: 'utf8' })
    .filter((file) => HTML.test(file))
    .map((file) => `/${file.replaceAll('\\', '/').replace(HTML, '')}`),
  '/cities?city=an',
  '/demos/table?planet=ar&sort=-diameter',
  '/demos/tasks?task=Buy+bread&done=Call+Luffy',
].sort();

/** The address of a page without its query. */
export const pathnameOf = (path: string) => path.split('?')[0] ?? '';

/** The address of each Markdown and text file in the build. */
export const TEXT_FILES = globSync('**/*.{md,txt}', { cwd: ASSETS }).map(
  (file) => `/${file.replaceAll('\\', '/')}`,
);

/** The pages of the examples that need the full window. They have no header, and `noindex`. */
export const OWN_PAGES = OWN_PAGE_LIST.map(({ path }) => path);

/** The addresses of all files that Vite built for the browser. */
export const BUILT_FILES = readdirSync(join(ASSETS, '_astro'), {
  recursive: true,
  withFileTypes: true,
})
  .filter((entry) => entry.isFile())
  .map(
    ({ parentPath, name }) => `/${relative(ASSETS, join(parentPath, name)).replaceAll('\\', '/')}`,
  );

/** The address of the script or the CSS of an example. The name of the file does not show it. */
export function fileOf(example: string, type: 'js' | 'css'): string {
  const text = type === 'js' ? `(\`${example}\`,` : example;
  const files = BUILT_FILES.filter(
    (file) => file.endsWith(`.${type}`) && readFileSync(join(ASSETS, file), 'utf8').includes(text),
  );
  if (files.length !== 1)
    throw new Error(`${example} has ${files.length} files of the type ${type}`);
  return files[0] ?? '';
}

export const PHONE = { width: 390, height: 844 };
export const DESKTOP = { width: 1440, height: 900 };

/** The details of a test that does not run in each browser. `playwright.config.ts` reads the tags. */
export const CHROMIUM_ONLY = { tag: '@chromium-only' };
export const NOT_CHROMIUM = { tag: '@not-chromium' };

/** The router preloads the CSS of the next page. On a slow computer, the browser looks for unused preloads before the swap. */
const CSS_PRELOAD = /\.css was preloaded using link preload but not used/;

/** Firefox writes this warning when it sees `localhost` as a site that only sends its visitors to another one. */
const BOUNCE_TRACKER =
  /^\[JavaScript Warning: "“localhost” has been classified as a bounce tracker\. If it does not receive user activation within the next [\d,]+ seconds it will have its state purged\."\]$/;

const isNotFoundPage = (url: string) => new URL(url).pathname === '/404';

export const test = base.extend<{ errors: string[] }>({
  // A text that fades in has a weak contrast for a moment. A test of a motion asks for `no-preference`.
  reducedMotion: 'reduce',
  // Each test fails if its page has an error, except when the test expects one and empties the list.
  errors: [
    async ({ page, browserName }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(String(error)));
      page.on('console', (message) => {
        // Playwright causes this warning in Firefox, not the page.
        if (message.text().includes('debugger eval code')) return;
        // The page uses this CSS directly after the swap.
        if (message.type() === 'warning' && CSS_PRELOAD.test(message.text())) return;
        if (
          browserName === 'firefox' &&
          message.type() === 'warning' &&
          BOUNCE_TRACKER.test(message.text())
        ) {
          return;
        }
        if (isNotFoundPage(page.url())) return;
        if (['error', 'warning'].includes(message.type())) errors.push(message.text());
      });
      page.on('response', (response) => {
        if (response.status() >= 400 && !isNotFoundPage(response.url())) {
          errors.push(`${response.status()} ${response.url()}`);
        }
      });
      // The preview server sends `Vary: Origin`. WebKit then loads a preloaded font again.
      if (browserName === 'webkit') {
        await page.route('**/*.woff2', async (route) => {
          const response = await route.fetch();
          const { vary, ...headers } = response.headers();
          return route.fulfill(vary === 'Origin' ? { response, headers } : { response });
        });
      }
      await use(errors);
      // A request can still wait when the test ends.
      await page.unrouteAll({ behavior: 'ignoreErrors' });
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

/** Opens a page, and waits until its components are ready. */
export async function open(page: Page, path: string) {
  await page.goto(path);
  const needsSearch = !OWN_PAGES.includes(path);
  await page.waitForFunction(
    (tag) => (!tag || customElements.get(tag)) && document.fonts.ready,
    needsSearch ? 'site-search' : '',
  );
}

/** Firefox and WebKit change the size a moment after the call. */
export async function resize(page: Page, viewport: { width: number; height: number }) {
  await page.setViewportSize(viewport);
  await expect.poll(() => page.evaluate(() => innerWidth)).toBe(viewport.width);
}

/** Waits until the script of an example is ready. It comes after the scripts of the page. */
export async function waitForExample(page: Page, name: string) {
  await page.waitForFunction((tag) => customElements.get(tag) !== undefined, name);
}

/** Opens a page, and returns the result of the example on it, without its code. `title` is the text of its link. */
export async function openExample(page: Page, path: string, name: string, title: string) {
  await open(page, path);
  await waitForExample(page, name);
  return page.getByRole('region', { name: title, exact: true }).locator('.result');
}

/** Moves with the keyboard until the element has the focus. */
export async function tabTo(page: Page, target: Locator, key: 'Tab' | 'Shift+Tab' = 'Tab') {
  // Safari on a Mac moves to buttons only with the Option key, or with a setting.
  const isSafari = page.context().browser()?.browserType().name() === 'webkit';
  const press = isSafari && process.platform === 'darwin' ? `Alt+${key}` : key;
  const isFocused = () => target.evaluate((element) => element === document.activeElement);
  for (let count = 0; count < 40; count++) {
    if (await isFocused()) return;
    await page.keyboard.press(press);
  }
  await expect(target).toBeFocused();
}

/** The number of pixels that the page is wider than the screen. */
export const extraWidthOf = (page: Page) =>
  page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  });

export { expect, PAGE_TYPES };
