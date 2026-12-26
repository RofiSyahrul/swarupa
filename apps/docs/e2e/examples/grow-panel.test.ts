import { expect, openExample, test } from '../site.ts';

test('the handler measures the panel that it opened', async ({ page }) => {
  const example = await openExample(page, '/api/signals/flush', 'grow-panel', 'Growing panel');
  const height = example.getByRole('status');
  const button = example.getByRole('button', { name: 'Show the text' });
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  const real = await example.locator('.panel').evaluate((panel) => panel.clientHeight);
  expect(real).toBeGreaterThan(0);
  await expect(height).toHaveText(String(real));
  await button.click();
  await expect(height).toHaveText('0');
});
