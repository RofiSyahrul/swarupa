import { expect, openExample, test } from '../site.ts';

test('the count starts from the text of the server', async ({ page }) => {
  const example = await openExample(page, '/api/signals/signal', 'click-counter', 'Click counter');
  const output = example.getByRole('status');
  await expect(output).toHaveText('3');
  await example.getByRole('button', { name: 'Add one' }).dblclick();
  await expect(output).toHaveText('5');
});
