import { expect, openExample, test } from '../site.ts';

test('the width of the bar follows the slider', async ({ page }) => {
  const example = await openExample(page, '/api/page/bind-style', 'volume-slider', 'Volume slider');
  const share = () =>
    example.locator('.bar').evaluate((bar) => {
      const { width } = getComputedStyle(bar, '::before');
      return Math.round((100 * Number.parseFloat(width)) / bar.clientWidth);
    });
  expect(await share()).toBe(40);
  const slider = example.getByRole('slider', { name: 'Volume' });
  await slider.fill('75');
  await expect.poll(share).toBe(75);
});
