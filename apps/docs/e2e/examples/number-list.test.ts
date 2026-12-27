import { expect, openExample, test } from '../site.ts';

test('a change of one row changes the sum, also with an empty input', async ({ page }) => {
  const example = await openExample(page, '/guide/lists', 'number-list', 'Number list');
  const inputs = example.getByLabel('Number');
  const sum = example.getByRole('status');
  await expect(inputs).toHaveCount(2);
  await expect(inputs.first()).toHaveValue('4');
  await expect(inputs.last()).toHaveValue('6');
  await expect(sum).toHaveText('10');
  await inputs.first().fill('5');
  await expect(sum).toHaveText('11');
  await inputs.last().fill('');
  await expect(sum).toHaveText('5');
  await expect(inputs.first()).toHaveValue('5');
});
