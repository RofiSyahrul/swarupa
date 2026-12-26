import { expect, openExample, test } from '../site.ts';

test('the total follows both inputs, and an empty number counts as 0', async ({ page }) => {
  const example = await openExample(page, '/api/signals/computed', 'order-total', 'Order total');
  const total = example.getByRole('status');
  await expect(total).toHaveText('24');
  await example.getByLabel('Tickets').fill('3');
  await expect(total).toHaveText('36');
  await example.getByLabel('Gift box').check();
  await expect(total).toHaveText('39');
  await example.getByLabel('Tickets').fill('');
  await expect(total).toHaveText('3');
});
