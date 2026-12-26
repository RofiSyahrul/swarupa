import { expect, open, test, waitForExample } from '../site.ts';

test('the button shows a mark after a click', async ({ page }) => {
  await open(page, '/api/setup/define');
  await waitForExample(page, 'save-button');
  const button = page
    .getByRole('region', { name: 'Save button' })
    .getByRole('button', { name: 'Save' });
  const mark = () => button.evaluate((element) => getComputedStyle(element, '::after').content);
  await expect.poll(mark).toBe('none');
  await button.click();
  await expect.poll(mark).toContain('✓');
});
