import { expect, openExample, test } from '../site.ts';

test('the button opens and closes the text', async ({ page }) => {
  const example = await openExample(page, '/api/page/bind-attr', 'info-panel', 'Info panel');
  const button = example.getByRole('button', { name: 'Delivery' });
  const text = example.getByText('We send your order');
  await expect(text).toBeHidden();
  await button.click();
  await expect(text).toBeVisible();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(example.locator('info-panel')).toHaveClass('is-open');
  await button.click();
  await expect(text).toBeHidden();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(example.locator('info-panel')).toHaveClass('');
});
