import { expect, openExample, test } from '../site.ts';

test('the button in the child changes the count of the parent', async ({ page }) => {
  const example = await openExample(page, '/guide/shared-values', 'count-box', 'Count box');
  const count = example.getByRole('status');
  await expect(count).toHaveText('3');
  const button = example.getByRole('button', { name: 'Add one' });
  await button.click();
  await expect(count).toHaveText('4');
  await button.click();
  await expect(count).toHaveText('5');
});
