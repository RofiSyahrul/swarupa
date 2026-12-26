import { expect, openExample, test } from '../site.ts';

test('the line follows the state, and not the note', async ({ page }) => {
  const example = await openExample(page, '/api/signals/untracked', 'change-log', 'Change log');
  const line = example.getByRole('status');
  await example.getByLabel('Note').fill('Paid');
  await expect(line).toHaveText('Open');
  await example.getByLabel('State').selectOption('Closed');
  await expect(line).toHaveText('Closed (Paid)');
});
