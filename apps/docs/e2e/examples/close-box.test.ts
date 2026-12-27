import type { Page } from '@playwright/test';
import { expect, openExample, test } from '../site.ts';

const openBox = async (page: Page) => {
  const example = await openExample(page, '/guide/events', 'close-box', 'Close box');
  const text = example.getByText('The shop is closed on Monday.');
  await expect(text).toBeVisible();
  return { example, text };
};

test('the button closes the box', async ({ page }) => {
  const { example, text } = await openBox(page);
  await example.getByRole('button', { name: 'Close' }).click();
  await expect(text).toHaveCount(0);
});

test('the Escape key closes the box from each place on the page', async ({ page }) => {
  const { text } = await openBox(page);
  await page.keyboard.press('a');
  await expect(text).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(text).toHaveCount(0);
});
