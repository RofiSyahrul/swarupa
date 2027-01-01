/** The tests that open each page of the site. The name of each test starts with the address of its page. */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import {
  CHROMIUM_ONLY,
  DESKTOP,
  expect,
  extraWidthOf,
  NOT_CHROMIUM,
  OWN_PAGES,
  open,
  PAGES,
  PHONE,
  pathnameOf,
  resize,
  test,
} from './site.ts';

const SMALL_PHONE = { width: 320, height: 640 };
const SIZES = [
  // This size is for the width of the page only, and the themes have the same width.
  { viewport: SMALL_PHONE, themes: ['light'] },
  { viewport: PHONE, themes: ['light', 'dark'] },
  { viewport: DESKTOP, themes: ['light', 'dark'] },
] as const;

/** Checks the open page in each theme of a size. The test continues after a problem, to find all of them. */
async function checkSize(
  page: Page,
  path: string,
  { viewport, themes }: (typeof SIZES)[number],
  browserName: string,
) {
  for (const colorScheme of themes) {
    await page.emulateMedia({ colorScheme });
    const state = `${path} at ${viewport.width} px in ${colorScheme}`;
    expect.soft(await extraWidthOf(page), `${state}: pixels outside the screen`).toBe(0);
    // This check is slow. A problem that only another browser has is rare, and stays hidden here.
    if (browserName !== 'chromium' || viewport === SMALL_PHONE) continue;
    const { violations } = await new AxeBuilder({ page }).analyze();
    const problems = violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)]);
    expect.soft(problems, `${state}: accessibility`).toEqual([]);
  }
}

for (const path of PAGES) {
  for (const size of SIZES) {
    test(
      `${path} is correct at ${size.viewport.width} px`,
      CHROMIUM_ONLY,
      async ({ page, browserName }) => {
        await page.setViewportSize(size.viewport);
        await page.emulateMedia({ colorScheme: 'light' });
        await open(page, path);
        await checkSize(page, path, size, browserName);
      },
    );
  }

  // A load is slow, so these browsers change the size of the open page.
  test(`${path} is correct in each size`, NOT_CHROMIUM, async ({ page, browserName }) => {
    await page.setViewportSize(PHONE);
    await page.emulateMedia({ colorScheme: 'light' });
    await open(page, path);
    for (const size of SIZES) {
      await resize(page, size.viewport);
      // The scripts of the page follow the new size in the next frame.
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      );
      await checkSize(page, path, size, browserName);
    }
  });

  test(
    `${path} has links that work and complete meta data`,
    CHROMIUM_ONLY,
    async ({ page, request }) => {
      await open(page, path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);

      const links = await page
        .locator('a[href]')
        .evaluateAll((all) => all.map((link) => link.getAttribute('href') ?? ''));
      const internal = [...new Set(links.filter((link) => link.startsWith('/')))];
      for (const link of internal) {
        const [address = '', hash] = link.split('#');
        expect(address === '/' || !address.endsWith('/'), link).toBe(true);
        const response = await request.get(address, { maxRedirects: 0 });
        expect(response.status(), link).toBe(200);
        if (hash) expect(await response.text(), link).toContain(`id="${hash}"`);
      }

      for (const link of await page.locator('a[href^="http"]').all()) {
        await expect(link).toHaveAttribute('target', '_blank');
        await expect(link).toHaveAccessibleName(/\(opens in a new tab\)$/);
      }

      const content = (name: string) =>
        page.locator(`meta[name="${name}"], meta[property="${name}"]`).getAttribute('content');
      const title = await content('og:title');
      const description = await content('description');
      expect(title).toBeTruthy();
      expect(description?.length).toBeGreaterThan(20);
      expect(await page.title()).toContain(title ?? '');
      expect(await content('og:description')).toBe(description);
      expect(await content('twitter:title')).toBe(title);
      expect(await content('twitter:description')).toBe(description);
      expect(await content('twitter:card')).toBe('summary_large_image');

      const pathname = pathnameOf(path);
      const address = await content('og:url');
      expect(new URL(address ?? '').pathname).toBe(pathname);
      if (['/404', ...OWN_PAGES].includes(pathname))
        expect(await content('robots')).toBe('noindex');
      else expect(await page.locator('link[rel=canonical]').getAttribute('href')).toBe(address);

      const image = await content('og:image');
      expect(image).toMatch(/^https?:/);
      expect(await content('twitter:image')).toBe(image);
      const response = await request.get(new URL(image ?? '').pathname);
      expect(response.headers()['content-type']).toBe('image/png');
    },
  );
}
