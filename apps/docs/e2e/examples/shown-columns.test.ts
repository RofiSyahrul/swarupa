import type { Page } from '@playwright/test';
import { expect, openExample, test } from '../site.ts';

const openColumns = (page: Page) =>
  openExample(page, '/api/signals/saved-signal', 'shown-columns', 'Shown columns');

test('a hidden column stays hidden after a reload', async ({ page }) => {
  const example = await openColumns(page);
  const columns = example.getByRole('columnheader');
  await expect(columns).toHaveText(['Ferry to', 'Time', 'Price']);
  await example.getByLabel('Time').uncheck();
  await expect(columns).toHaveText(['Ferry to', 'Price']);
  await expect(example.getByRole('cell', { name: '09:30' })).toHaveCount(0);
  await openColumns(page);
  await expect(example.getByLabel('Time')).not.toBeChecked();
  await expect(columns).toHaveText(['Ferry to', 'Price']);
  await example.getByLabel('Time').check();
  await expect(columns).toHaveText(['Ferry to', 'Time', 'Price']);
});

test('old data in the storage does not break the table', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('hidden-columns', '{"time":true}'));
  const example = await openColumns(page);
  await expect(example.getByRole('columnheader')).toHaveText(['Ferry to', 'Time', 'Price']);
  await example.getByLabel('Price').uncheck();
  await expect(example.getByRole('columnheader')).toHaveText(['Ferry to', 'Time']);
});
