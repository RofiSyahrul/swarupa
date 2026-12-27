import type { Page } from '@playwright/test';
import { DESKTOP, expect, open, PHONE, test, waitForExample } from '../site.ts';

const PATH = '/examples/page-header';

const heightOf = (page: Page) =>
  page.locator('page-header').evaluate((header) => header.getBoundingClientRect().height);
const positions = (page: Page) =>
  Promise.all(
    [page.getByText('Paper boats'), page.getByRole('link', { name: 'Hat' })].map(async (part) => {
      const box = await part.boundingBox();
      return (box?.y ?? 0) + (box?.height ?? 0) / 2;
    }),
  );

async function openPage(page: Page) {
  await open(page, PATH);
  await waitForExample(page, 'page-header');
}

for (const viewport of [PHONE, DESKTOP, { width: 1440, height: 2000 }]) {
  test(`a scroll makes the header small at ${viewport.width} x ${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await openPage(page);
    const high = await heightOf(page);
    await page.mouse.move(100, 400);
    await page.mouse.wheel(0, 400);
    await expect.poll(() => heightOf(page)).toBeLessThan(high);
    // The header stays at the top of the window.
    await expect
      .poll(() =>
        page.locator('page-header').evaluate((header) => header.getBoundingClientRect().y),
      )
      .toBe(0);
    await page.mouse.wheel(0, -400);
    await expect.poll(() => heightOf(page)).toBe(high);
  });
}

test('the size changes one time near the limit, and not again and again', async ({ page }) => {
  await openPage(page);
  await page.evaluate(() => {
    const header = document.querySelector('page-header');
    if (!header) return;
    document.body.dataset.changes = '0';
    new MutationObserver((records) => {
      document.body.dataset.changes = String(
        Number(document.body.dataset.changes) + records.length,
      );
    }).observe(header, { attributeFilter: ['class'], attributeOldValue: true });
    scrollTo(0, 101);
  });
  await expect(page.locator('page-header')).toHaveClass(/is-small/);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => scrollY)).toBe(101);
  await expect(page.locator('body')).toHaveAttribute('data-changes', '1');
});

test('a wide window has the links next to the name', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await openPage(page);
  const isInOneRow = async () => {
    const [name = 0, link = 0] = await positions(page);
    return Math.abs(name - link) < 12;
  };
  expect(await isInOneRow()).toBe(true);
  await page.setViewportSize(PHONE);
  await expect.poll(isInOneRow).toBe(false);
  await page.setViewportSize(DESKTOP);
  await expect.poll(isInOneRow).toBe(true);
});

test('a link of the header shows its heading below the header', async ({ page }) => {
  await openPage(page);
  await page.getByRole('link', { name: 'Hat' }).click();
  await expect(page).toHaveURL(`${PATH}#hat`);
  const heading = page.getByRole('heading', { name: 'Make a hat' });
  await expect(heading).toBeInViewport({ ratio: 1 });
  const top = await heading.evaluate((element) => element.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(await heightOf(page));
});
