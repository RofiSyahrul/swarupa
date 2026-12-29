import type { Page } from '@playwright/test';
import { expect, open, PHONE, test, waitForExample } from '../site.ts';

const link = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name });
const current = (page: Page) => page.locator('reading-page nav [aria-current]');
const read = (page: Page) => page.locator('reading-page nav .is-read');
/** The part of the window that the line fills. */
const progress = (page: Page) =>
  page
    .locator('.progress')
    .evaluate((line) => Math.round((line.getBoundingClientRect().width / innerWidth) * 100));
/** Scroll until the top of the section is this number of pixels below the middle of the window. */
const scrollToSection = (page: Page, index: number, below: number) =>
  page
    .locator('reading-page section')
    .nth(index)
    .evaluate((section, distance) => {
      scrollBy(0, section.getBoundingClientRect().top - innerHeight / 2 - distance);
    }, below);

// With an odd height, the middle of the window is between two pixels.
for (const viewport of [PHONE, { width: 1280, height: 721 }]) {
  test(`the links follow the reader at ${viewport.width} x ${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await open(page, '/examples/reading-page');
    await waitForExample(page, 'reading-page');
    await expect.poll(() => progress(page)).toBe(0);

    await scrollToSection(page, 1, 10);
    await expect(current(page)).toHaveText('Soil');
    await expect(read(page)).toHaveText(['Soil']);
    await scrollToSection(page, 1, -10);
    await expect(current(page)).toHaveText('Seeds');
    await expect(read(page)).toHaveText(['Soil', 'Seeds']);

    await page.evaluate(() => scrollTo(0, 1e6));
    await expect.poll(() => progress(page)).toBe(100);
    await expect(current(page)).toHaveText('Water');

    // A section keeps its mark, but the reader is in another one now.
    await scrollToSection(page, 0, -10);
    await expect(current(page)).toHaveText('Soil');
    await expect(read(page)).toHaveText(['Soil', 'Seeds', 'Water']);
  });
}

test('the border between two sections marks only one link', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, '/examples/reading-page');
  await waitForExample(page, 'reading-page');
  for (const below of [2, 1, 0, -1]) {
    await scrollToSection(page, 1, below);
    await page.waitForTimeout(100);
    expect(await current(page).count()).toBeLessThanOrEqual(1);
  }
});

test('the line also follows the height of the window', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, '/examples/reading-page');
  await waitForExample(page, 'reading-page');
  await page.evaluate(() => scrollTo(0, 300));
  await expect.poll(() => progress(page)).toBeGreaterThan(0);
  const before = await progress(page);
  await page.setViewportSize({ width: 1280, height: 400 });
  await expect.poll(() => progress(page)).not.toBe(before);
});

test('a link shows its heading below the line', async ({ page }) => {
  await open(page, '/examples/reading-page');
  await waitForExample(page, 'reading-page');
  await link(page, 'Seeds').click();
  const heading = page.getByRole('heading', { name: 'Put the seeds in' });
  await expect(heading).toBeInViewport({ ratio: 1 });
  const top = await heading.evaluate((element) => element.getBoundingClientRect().top);
  const bottom = await page
    .locator('.progress')
    .evaluate((line) => line.getBoundingClientRect().bottom);
  expect(top).toBeGreaterThanOrEqual(bottom);
});
