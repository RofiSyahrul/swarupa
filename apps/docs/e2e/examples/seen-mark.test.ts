import { expect, openExample, test } from '../site.ts';

test('the text changes when the end comes into view', async ({ page }) => {
  const example = await openExample(page, '/api/setup/on-visible', 'seen-mark', 'Seen mark');
  const output = example.getByRole('status');
  await example.getByRole('region', { name: 'Text' }).scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  await expect(output).toHaveText('a part');
  await example.getByText('This is the end.').scrollIntoViewIfNeeded();
  await expect(output).toHaveText('all');
});
