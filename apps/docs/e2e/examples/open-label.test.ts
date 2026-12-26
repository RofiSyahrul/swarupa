import { expect, openExample, test } from '../site.ts';

test('the text follows the details', async ({ page }) => {
  const example = await openExample(page, '/api/setup/read-attr', 'open-label', 'Open label');
  const output = example.getByRole('status');
  await expect(output).toHaveText('hidden');
  await example.getByText('Opening hours').click();
  await expect(output).toHaveText('visible');
  await example.getByText('Opening hours').click();
  await expect(output).toHaveText('hidden');
});
