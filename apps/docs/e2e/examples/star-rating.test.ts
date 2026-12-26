import { expect, openExample, test } from '../site.ts';

test('the form reads and writes the stars', async ({ page }) => {
  const example = await openExample(page, '/api/setup/expose-prop', 'star-rating', 'Star rating');
  const stars = example.locator('star-rating').getByRole('button');
  await example.getByRole('button', { name: '4 stars' }).click();
  await expect(stars).toHaveText(['★', '★', '★', '★', '☆']);
  await example.getByRole('button', { name: 'Send' }).click();
  await expect(example.getByRole('status')).toHaveText('You sent 4 of 5 stars.');
  await example.getByRole('button', { name: 'Clear' }).click();
  await expect(stars).toHaveText(['☆', '☆', '☆', '☆', '☆']);
});
