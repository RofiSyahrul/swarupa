import type { Page } from '@playwright/test';
import { expect, openExample, test } from '../site.ts';

const openCount = async (page: Page) =>
  (await openExample(page, '/api/signals/saved-signal', 'visit-count', 'Visit count')).getByRole(
    'status',
  );

test('the count goes up with each load, and a new tab has its own count', async ({
  page,
  context,
}) => {
  await expect(await openCount(page)).toHaveText('1');
  await expect(await openCount(page)).toHaveText('2');
  const other = await context.newPage();
  await expect(await openCount(other)).toHaveText('1');
  await expect(await openCount(page)).toHaveText('3');
});

test('a saved text that is not a number starts a new count', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('visits', '"many"'));
  await expect(await openCount(page)).toHaveText('1');
});
