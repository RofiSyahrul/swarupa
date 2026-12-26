import { expect, openExample, test } from '../site.ts';

test('the total comes from the JSON of the server', async ({ page }) => {
  const example = await openExample(page, '/api/setup/get-json', 'week-total', 'Week total');
  const output = example.getByRole('status');
  await expect(output).toHaveText('25');
  await example.getByLabel('With the weekend').check();
  await expect(output).toHaveText('42');
});
