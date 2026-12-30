import { expect, openExample, test } from '../site.ts';

test('the texts follow the checkboxes, the button and a reset', async ({ page }) => {
  const example = await openExample(page, '/guide/forms', 'topping-form', 'Topping form');
  const names = example.locator('.names');
  const total = example.locator('.total');
  await expect(example.getByRole('checkbox', { name: 'Olives' })).toBeChecked();
  await expect(names).toHaveText('Olives');
  await example.getByRole('checkbox', { name: 'Peppers' }).check();
  await expect(names).toHaveText('Olives, Peppers');
  await expect(total).toHaveText('4');
  await example.getByRole('button', { name: 'Select all' }).click();
  await expect(example.getByRole('checkbox', { name: 'Onions' })).toBeChecked();
  await expect(total).toHaveText('6');
  for (const name of ['Olives', 'Onions', 'Peppers']) await example.getByLabel(name).uncheck();
  await expect(names).toHaveText('none');
  await example.getByRole('button', { name: 'Reset' }).click();
  await expect(names).toHaveText('Olives');
});
