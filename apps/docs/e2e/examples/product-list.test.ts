import { expect, openExample, test } from '../site.ts';

test('the filter finds a name or a kind, and removed rows come back', async ({ page }) => {
  const example = await openExample(
    page,
    '/start/server-languages',
    'product-list',
    'Product list',
  );
  const filter = example.getByRole('searchbox', { name: 'Filter' });
  const rows = example.getByRole('listitem');
  const all = ['Straw hat: $25', 'Cooking pot: $40', 'Frying pan: $30'];
  await expect(rows).toHaveText(all);
  await filter.fill('HAT');
  await expect(rows).toHaveText(['Straw hat: $25']);
  await filter.fill('kitchen');
  await expect(rows).toHaveText(['Cooking pot: $40', 'Frying pan: $30']);
  await filter.fill('');
  await expect(rows).toHaveText(all);
});
