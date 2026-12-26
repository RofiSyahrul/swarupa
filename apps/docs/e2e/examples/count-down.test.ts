import { expect, openExample, test } from '../site.ts';

test('the timer runs, stops at a pause, and starts again after 0', async ({ page }) => {
  await page.clock.install();
  const example = await openExample(page, '/api/setup/on-cleanup', 'count-down', 'Count-down');
  const text = example.locator('.left');
  const button = example.getByRole('button');
  await button.click();
  await expect(button).toHaveText('Pause');
  await page.clock.runFor(3000);
  await expect(text).toHaveText('7');
  await button.click();
  await expect(button).toHaveText('Start');
  await page.clock.runFor(3000);
  await expect(text).toHaveText('7');
  await button.click();
  await page.clock.runFor(9000);
  await expect(text).toHaveText('0');
  await expect(button).toHaveText('Start');
  await button.click();
  await expect(text).toHaveText('10');
});
