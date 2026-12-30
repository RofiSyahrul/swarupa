import type { Page } from '@playwright/test';
import { expect, openExample, test } from '../site.ts';

test.use({ timezoneId: 'Asia/Jakarta' });

const openVisit = async (page: Page) =>
  (await openExample(page, '/api/signals/saved-signal', 'last-visit', 'Last visit')).getByRole(
    'status',
  );

test('the text has the time of the visit before this one', async ({ page }) => {
  await page.clock.setFixedTime('2026-12-30T03:04:05Z');
  await expect(await openVisit(page)).toHaveText('none');
  // Safari writes "at" between the date and the time.
  await page.clock.setFixedTime('2026-12-31T06:07:08Z');
  await expect(await openVisit(page)).toHaveText(/^Dec 30, 2026(?:,| at) 10:04:05\sAM$/);
  await expect(await openVisit(page)).toHaveText(/^Dec 31, 2026(?:,| at) 1:07:08\sPM$/);
});

test('a saved text that is not a date gives no last visit', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('last-visit', '"yesterday"'));
  await expect(await openVisit(page)).toHaveText('none');
});
